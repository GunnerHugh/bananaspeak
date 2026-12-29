import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';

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

const ERRORS: Record<string, string> = {
  'not-allowed': '마이크 권한이 꺼져 있어요. 브라우저 설정에서 허용하거나 타이핑으로 진행해 주세요.',
  'service-not-allowed': '여기서는 음성 인식을 쓸 수 없어요. 타이핑으로 진행해 주세요.',
  'audio-capture': '마이크를 찾지 못했어요. 연결을 확인해 주세요.',
  'no-speech': '소리가 들리지 않았어요. 마이크를 누르고 다시 말해보세요.',
  network: '음성 인식에는 인터넷 연결이 필요해요. 타이핑으로 진행해 주세요.',
};

export function useSpeechInput(onText: (text: string) => void, onDone?: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');
  const active = useRef<Recognition | null>(null);
  const handlers = useRef({ onText, onDone });
  handlers.current = { onText, onDone };

  const start = useCallback(() => {
    const Ctor = getRecognition();
    if (!Ctor || active.current) return;
    stopSpeaking(); // 튜터 목소리가 마이크에 섞이지 않도록
    setError('');
    let heard = '';
    const rec = new Ctor();
    rec.lang = 'en-US';
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = (e) => {
      heard = Array.from(e.results, (r) => r[0].transcript).join(' ').replace(/\s+/g, ' ').trim();
      handlers.current.onText(heard);
    };
    rec.onerror = (e) => {
      if (e.error !== 'aborted') setError(ERRORS[e.error] ?? '음성 인식이 멈췄어요. 다시 눌러 주세요.');
    };
    rec.onend = () => {
      active.current = null;
      setListening(false);
      if (heard) handlers.current.onDone?.(heard);
    };
    try {
      rec.start();
      active.current = rec;
      setListening(true);
    } catch {
      setError('마이크를 시작하지 못했어요. 다시 눌러 주세요.');
    }
  }, []);

  const stop = useCallback(() => active.current?.stop(), []);

  useEffect(
    () => () => {
      const rec = active.current;
      if (!rec) return;
      rec.onresult = rec.onend = rec.onerror = null;
      rec.abort();
      active.current = null;
    },
    [],
  );

  return { supported: Boolean(getRecognition()), listening, error, start, stop };
}
