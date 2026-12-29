import { useSyncExternalStore } from 'react';

/* 원어민 발음 재생 (TTS). 말하기 인식은 useSpeech.ts에 있습니다. */

const PREFERRED = ['Samantha', 'Ava', 'Google US English', 'Microsoft Aria', 'Microsoft Jenny'];

function pickVoice(): SpeechSynthesisVoice | undefined {
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.replace('_', '-') === 'en-US');
  return PREFERRED.map((name) => voices.find((v) => v.name.includes(name))).find(Boolean) ?? voices[0];
}

export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;
// 일부 브라우저는 음성 목록을 늦게 불러오므로 미리 요청해 둡니다.
if (canSpeak) speechSynthesis.getVoices();

export const NORMAL = 1;
export const SLOW = 0.8;

/** 지금 읽고 있는 문장과 속도. 재생 버튼이 '멈추기'로 바뀌는 데 씁니다. */
interface Speaking {
  text: string;
  rate: number;
}
let speaking: Speaking | null = null;
const listeners = new Set<() => void>();
function setSpeaking(next: Speaking | null) {
  speaking = next;
  listeners.forEach((notify) => notify());
}
export function useSpeaking() {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    () => speaking,
  );
}

export function speak(text: string, rate = NORMAL) {
  if (!canSpeak) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  u.rate = rate;
  const voice = pickVoice();
  if (voice) u.voice = voice;
  // 취소된 이전 문장의 이벤트가 새 문장의 상태를 지우지 않도록 확인합니다.
  const mine = { text, rate };
  const done = () => { if (speaking === mine) setSpeaking(null); };
  u.onend = done;
  u.onerror = done;
  setSpeaking(mine);
  speechSynthesis.speak(u);
}

export function stopSpeaking() {
  if (!canSpeak) return;
  speechSynthesis.cancel();
  if (speaking) setSpeaking(null);
}

/** 성공을 진동으로도 알립니다. 지원하지 않는 기기(iOS 등)에서는 아무 일도 하지 않습니다. */
export const buzz = () => void navigator.vibrate?.(20);
