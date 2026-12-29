import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { loadCapability, type Dictation } from './claude';

/* ---------- TTS ---------- */

const PREFERRED = ['Samantha', 'Ava', 'Google US English', 'Microsoft Aria', 'Microsoft Jenny'];

function pickVoice(): SpeechSynthesisVoice | undefined {
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.replace('_', '-') === 'en-US');
  return PREFERRED.map((name) => voices.find((v) => v.name.includes(name))).find(Boolean) ?? voices[0];
}

export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;
// 일부 브라우저는 음성 목록을 늦게 불러오므로 미리 요청해 둡니다.
if (canSpeak) speechSynthesis.getVoices();

/** 지금 읽고 있는 문장. 재생 버튼이 '멈추기'로 바뀌는 데 씁니다. */
let speakingText = '';
const listeners = new Set<() => void>();
function setSpeaking(text: string) {
  speakingText = text;
  listeners.forEach((notify) => notify());
}
export function useSpeakingText() {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    () => speakingText,
  );
}

export function speak(text: string, slow = false) {
  if (!canSpeak) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  u.rate = slow ? 0.75 : 0.95;
  const voice = pickVoice();
  if (voice) u.voice = voice;
  // 취소된 이전 문장의 이벤트가 새 문장의 상태를 지우지 않도록 확인합니다.
  let current = true;
  const done = () => {
    if (current && speakingText === text) setSpeaking('');
    current = false;
  };
  u.onend = done;
  u.onerror = done;
  setSpeaking(text);
  speechSynthesis.speak(u);
}

export function stopSpeaking() {
  if (!canSpeak) return;
  speechSynthesis.cancel();
  if (speakingText) setSpeaking('');
}

/** 성공을 진동으로도 알립니다. 지원하지 않는 기기(iOS 등)에서는 아무 일도 하지 않습니다. */
export const buzz = () => void navigator.vibrate?.(20);

/* ---------- STT ---------- */

interface RecognitionResultEvent {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}
interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onstart: (() => void) | null;
  onresult: ((e: RecognitionResultEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type RecognitionCtor = new () => Recognition;

function getRecognition(): RecognitionCtor | undefined {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

const KEYBOARD = '입력창을 누르고 키보드의 마이크로 말하거나 타이핑해 주세요.';
const NOT_HEARD = '소리가 들리지 않았어요. 마이크를 누르고 다시 말해보세요.';
const FAILED = `음성 인식이 멈췄어요. 다시 누르거나, ${KEYBOARD}`;
const ERRORS: Record<string, string> = {
  'not-allowed': `여기서는 마이크를 쓸 수 없어요. 권한을 허용하거나, ${KEYBOARD}`,
  'service-not-allowed': `여기서는 음성 인식을 쓸 수 없어요. ${KEYBOARD}`,
  'audio-capture': `마이크를 찾지 못했어요. ${KEYBOARD}`,
  'no-speech': NOT_HEARD,
  network: `음성 인식 서버에 연결하지 못했어요. ${KEYBOARD}`,
  // Claude 받아쓰기
  not_granted: `마이크 권한이 꺼져 있어요. ${KEYBOARD}`,
  unavailable: `여기서는 받아쓰기를 쓸 수 없어요. ${KEYBOARD}`,
  dismissed: '마이크를 쓰려면 허용을 눌러 주세요.',
  rate_limited: '지금은 받아쓰기가 붐벼요. 잠시 뒤 다시 눌러 주세요.',
};

/**
 * 인식 결과 조각을 한 문장으로 합칩니다.
 * 안드로이드는 앞 조각을 포함한 결과를 계속 덧붙여 보내므로("I" / "I have" / "I have been") 겹치면 긴 쪽만 남깁니다.
 */
export function joinTranscripts(parts: string[]): string {
  const clean = (s: string) => s.replace(/\s+/g, ' ').trim();
  return parts.map(clean).filter(Boolean).reduce((all, part) => {
    if (part.toLowerCase().startsWith(all.toLowerCase())) return part;
    return `${all} ${part}`;
  }, '');
}

/** 말하다 잠깐 생각하는 시간은 기다리고, 이만큼 조용하면 끝난 것으로 봅니다. */
const SILENCE_MS = 2500;
const NOTHING_HEARD_MS = 10_000;
/** 멈춘 뒤에도 브라우저가 끝났다고 알려주지 않으면 직접 마무리합니다. */
const STOP_GRACE_MS = 1500;
/** 시작하자마자 이유 없이 끝나면 한 번만 다시 켭니다. (아이폰에서 소리 재생 직후 자주 생김) */
const QUICK_END_MS = 1000;

const SLOW_START_MS = 6000;

type Phase = 'idle' | 'starting' | 'listening';
interface Session {
  stop(): void;
  cancel(): void;
}

export function useSpeechInput(onText: (text: string) => void, onDone?: (text: string) => void) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState('');
  const [dictation, setDictation] = useState<Dictation | null>(null);
  const session = useRef<Session | null>(null);
  const handlers = useRef({ onText, onDone });
  handlers.current = { onText, onDone };

  useEffect(() => {
    let mounted = true;
    void loadCapability('dictation').then((d) => mounted && setDictation(d));
    return () => { mounted = false; };
  }, []);

  const start = useCallback(() => {
    const Ctor = getRecognition();
    if (session.current || (!dictation && !Ctor)) return;
    stopSpeaking(); // 튜터 목소리가 마이크에 섞이지 않도록
    setError('');
    setPhase('starting');

    let heard = '';
    let finished = false;
    let silence: ReturnType<typeof setTimeout> | undefined;
    let grace: ReturnType<typeof setTimeout> | undefined;
    let release = () => {};
    let halt = () => {};
    let drop = () => {};
    let started = false;

    // 끝나는 길은 여럿이지만(정상 종료, 오류, 무응답) 마무리는 한 번만 합니다.
    const finish = (message = '') => {
      if (finished) return;
      finished = true;
      clearTimeout(silence);
      clearTimeout(grace);
      release();
      session.current = null;
      setPhase('idle');
      if (heard) handlers.current.onDone?.(heard);
      else if (message) setError(message);
    };
    const stop = () => {
      if (finished || grace) return;
      clearTimeout(silence);
      grace = setTimeout(() => finish(NOT_HEARD), STOP_GRACE_MS);
      halt();
    };
    const listening = () => {
      if (finished || started) return;
      started = true;
      clearTimeout(silence);
      setError('');
      setPhase('listening');
      silence = setTimeout(stop, NOTHING_HEARD_MS);
    };
    const hear = (text: string) => {
      if (finished || !text) return;
      listening();
      heard = text;
      handlers.current.onText(text);
      if (grace) return;
      clearTimeout(silence);
      silence = setTimeout(stop, SILENCE_MS);
    };

    // 권한을 묻는 중일 수 있어 끊지는 않고, 다른 방법만 알려 줍니다.
    silence = setTimeout(() => setError(`마이크가 아직 켜지지 않았어요. ${KEYBOARD}`), SLOW_START_MS);

    session.current = {
      // 아직 켜지는 중이면 기다리지 않고 바로 취소합니다.
      stop: () => (started ? stop() : (drop(), finish())),
      cancel: () => { heard = ''; drop(); finish(); },
    };

    if (dictation) {
      let settled = '';
      const off = [
        dictation.onPartial(({ text }) => hear(joinTranscripts([settled, text]))),
        dictation.onFinal(({ text }) => { settled = `${settled}${text}`.trim(); hear(settled); }),
        dictation.onState(({ state, reason }) => {
          if (state === 'listening') listening();
          if (state === 'idle') finish(ERRORS[reason ?? ''] ?? (reason === 'upstream_error' ? FAILED : NOT_HEARD));
        }),
      ];
      release = () => off.forEach((unsubscribe) => unsubscribe());
      halt = drop = () => void dictation.stop().catch(() => {});
      dictation.start({ language: 'en' }).catch((e: { code?: string }) => finish(ERRORS[e?.code ?? ''] ?? FAILED));
      return;
    }

    const listen = (retried: boolean) => {
      const rec = new Ctor!();
      const openedAt = Date.now();
      let reason = '';
      rec.lang = 'en-US';
      rec.interimResults = true;
      rec.continuous = true; // 중간에 잠깐 멈춰도 끊기지 않도록
      rec.onstart = listening;
      rec.onresult = (e) => hear(joinTranscripts(Array.from(e.results, (r) => r[0]?.transcript ?? '')));
      const end = () => {
        const quick = !heard && !grace && (!reason || reason === 'aborted') && Date.now() - openedAt < QUICK_END_MS;
        release();
        if (quick && !retried && !finished) listen(true);
        else finish(ERRORS[reason] ?? (grace ? NOT_HEARD : FAILED));
      };
      rec.onend = end;
      rec.onerror = (e) => {
        reason = e.error;
        // 오류 뒤에 onend를 보내지 않는 브라우저가 있어 잠시 뒤 직접 끝냅니다.
        setTimeout(() => { if (rec.onend) end(); }, 300);
      };
      release = () => { rec.onstart = rec.onresult = rec.onerror = rec.onend = null; };
      drop = () => { try { rec.abort(); } catch { /* 이미 끝난 경우 */ } };
      halt = () => { try { rec.stop(); } catch { /* 이미 끝난 경우 */ } };
      try {
        rec.start();
      } catch {
        finish(FAILED);
      }
    };
    listen(false);
  }, [dictation]);

  const stop = useCallback(() => session.current?.stop(), []);

  useEffect(() => {
    // 화면을 벗어나면 마이크를 놓아 줍니다. 돌아왔을 때 잠겨 있지 않도록 합니다.
    const hide = () => document.hidden && session.current?.stop();
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      session.current?.cancel();
    };
  }, []);

  return { supported: dictation !== null || Boolean(getRecognition()), phase, error, start, stop };
}
