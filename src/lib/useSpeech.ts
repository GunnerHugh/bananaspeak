import { useCallback, useEffect, useRef, useState } from 'react';
import { loadCapability, type Dictation } from './claude';
import { IOS, listenLocally, useEar } from './ear';
import { IN_APP } from './native';
import { micAlive, rigReport } from './rig';
import { stopSpeaking } from './speech';

/* 영어 말하기 인식 (STT) */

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
const SLOW_EAR = '받아 적는 데 너무 오래 걸렸어요. 다시 말해보세요.';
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

/** 핸즈프리: 마지막 말소리 뒤로 이만큼 조용하면 끝난 것으로 봅니다. */
const SILENCE_MS = 1800;
const NOTHING_HEARD_MS = 10_000;
/** 저절로 켜졌을 때는 생각할 시간을 더 줍니다. */
const AUTO_WAIT_MS = 25_000;
/** 멈춘 뒤에도 브라우저가 끝났다고 알려주지 않으면 직접 마무리합니다. */
const STOP_GRACE_MS = 1500;
/** 기기 안에서 받아 적을 때는 느린 기기도 기다려 줍니다. */
const LOCAL_GRACE_MS = 20_000;
/** 시작하자마자 이유 없이 끝나면 한 번만 다시 켭니다. (아이폰에서 소리 재생 직후 자주 생김) */
const QUICK_END_MS = 1000;

const SLOW_START_MS = 6000;

export type Phase = 'idle' | 'starting' | 'listening' | 'finishing';
interface Session {
  stop(): void;
  cancel(): void;
}

/** 이번에 말소리가 처음 들린 시각. 기기 안에서 인식할 때만 압니다. */
let voiceAt: number | null = null;
export const voiceStartedAt = () => voiceAt;

/** 저절로 켜는 것을 브라우저가 막았으면 다시 시도하지 않습니다. */
let autoBlocked = false;

/** 화면에 마이크가 여럿이어도(대화, 따라 말하기) 한 번에 하나만 켭니다. */
let active: Session | null = null;

interface Options {
  onText: (text: string) => void;
  onDone?: (text: string) => void;
  /** 말을 멈추면 자동으로 끝내기. 꺼져 있으면 마이크를 다시 누를 때까지 듣습니다. */
  handsFree: boolean;
}

export function useSpeechInput({ onText, onDone, handsFree }: Options) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState('');
  /** 앱에 든 음성 인식이 안 될 때의 점검 내용 */
  const [report, setReport] = useState('');
  const [dictation, setDictation] = useState<Dictation | null | undefined>(undefined);
  const earKind = useEar().kind;
  const local = earKind === 'ready' || earKind === 'waking';
  const session = useRef<Session | null>(null);
  const handlers = useRef({ onText, onDone, handsFree });
  handlers.current = { onText, onDone, handsFree };

  useEffect(() => {
    let mounted = true;
    void loadCapability('dictation').then((d) => mounted && setDictation(d));
    return () => { mounted = false; };
  }, []);

  /** auto: 누르지 않았는데 말할 차례라서 켜는 것 */
  const begin = useCallback((auto: boolean) => {
    const Ctor = getRecognition();
    if (session.current || (!dictation && !local && !Ctor)) return;
    active?.cancel();
    stopSpeaking(); // 튜터 목소리가 마이크에 섞이지 않도록
    voiceAt = null;
    setError('');
    setReport('');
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
      if (active === session.current) active = null;
      session.current = null;
      setPhase('idle');
      if (heard) handlers.current.onDone?.(heard);
      // 저절로 켜졌는데 아무 말이 없던 것은 잘못이 아니므로 조용히 끕니다.
      else if (auto && message === NOT_HEARD && (!local || micAlive())) return;
      else if (message) { setError(message); setReport(local && !dictation ? rigReport() : ''); if (auto) autoBlocked = true; }
    };
    const stop = () => {
      if (finished || grace) return;
      clearTimeout(silence);
      // 끝났다는 신호가 없으면 직접 끊습니다. 그대로 두면 다음 번 마이크가 열리지 않습니다.
      grace = setTimeout(() => { drop(); finish(local ? SLOW_EAR : NOT_HEARD); }, local ? LOCAL_GRACE_MS : STOP_GRACE_MS);
      setPhase('finishing');
      halt();
    };
    const listening = () => {
      if (finished || started) return;
      started = true;
      clearTimeout(silence);
      setError('');
      setPhase('listening');
      silence = setTimeout(stop, auto ? AUTO_WAIT_MS : NOTHING_HEARD_MS);
    };
    const hear = (text: string) => {
      if (finished || !text) return;
      listening();
      heard = text;
      handlers.current.onText(text);
      if (grace) return;
      clearTimeout(silence);
      if (handlers.current.handsFree) silence = setTimeout(stop, SILENCE_MS);
    };

    // 권한을 묻는 중일 수 있어 끊지는 않고, 다른 방법만 알려 줍니다.
    silence = setTimeout(() => setError(`마이크가 아직 켜지지 않았어요. ${KEYBOARD}`), SLOW_START_MS);

    session.current = {
      // 아직 켜지는 중이면 기다리지 않고 바로 취소합니다.
      stop: () => (started ? stop() : (drop(), finish())),
      cancel: () => { heard = ''; drop(); finish(); },
    };
    active = session.current;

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

    if (local) {
      const mic = listenLocally({
        onStart: listening,
        onVoice: () => { voiceAt = Date.now() - 250; clearTimeout(silence); },
        onText: (text) => {
          if (finished) return;
          heard = text;
          handlers.current.onText(text);
        },
        onSilence: () => { if (handlers.current.handsFree) stop(); },
        onFull: stop,
        onEnd: (reason) => finish(reason ? (ERRORS[reason] ?? FAILED) : NOT_HEARD),
      });
      halt = mic.stop;
      drop = mic.cancel;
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
  }, [dictation, local]);

  const start = useCallback(() => { autoBlocked = false; begin(false); }, [begin]);
  const autoStart = useCallback(() => { if (!autoBlocked && !active && !document.hidden) begin(true); }, [begin]);
  const stop = useCallback(() => session.current?.stop(), []);
  const cancel = useCallback(() => session.current?.cancel(), []);
  // Claude 받아쓰기는 눌러야만 켤 수 있고, 아이폰 사파리의 기본 인식은 두 번째부터 먹통이 되어 저절로 켜지 않습니다.
  const canAuto = dictation === null && (local || IN_APP || (!IOS && Boolean(getRecognition())));

  useEffect(() => {
    // 화면을 벗어나면 마이크를 놓아 줍니다. 돌아왔을 때 잠겨 있지 않도록 합니다.
    const hide = () => document.hidden && session.current?.stop();
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      session.current?.cancel();
    };
  }, []);

  return { supported: Boolean(dictation) || local || Boolean(getRecognition()), phase, error, report, start, autoStart, stop, cancel, canAuto };
}
