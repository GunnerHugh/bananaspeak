import { useSyncExternalStore } from 'react';
import VOICES from '../data/voices.json';

/*
 * 영어 발음 재생. 말하기 인식은 useSpeech.ts에 있습니다.
 * 교재 문장은 미리 만들어 둔 음성(public/voice)을 틀고,
 * AI가 그때그때 지어낸 문장만 기기에 들어 있는 목소리로 읽습니다.
 */

/** 음성을 찾을 때 쓰는 열쇠. 억양이 달라지는 물음표만 남기고 문장부호와 대소문자는 무시합니다. */
export const voiceKey = (text: string) =>
  text.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ?]+/g, ' ').replace(/\?(?!\s*$)/g, ' ').replace(/\s+/g, ' ').replace(/ \?$/, '?').trim();

/** 문장마다 [파일 번호, 시작 바이트, 길이]. scripts/make-voices.py가 만듭니다. */
const packs: string[] = VOICES.packs;
const clips = new Map(Object.entries(VOICES.clips as Record<string, number[]>));
const clipFor = (text: string) => clips.get(voiceKey(text));
export const hasClip = (text: string) => clipFor(text) !== undefined;

const loaded = new Map<string, Promise<ArrayBuffer>>();
function load(path: string) {
  let bytes = loaded.get(path);
  if (!bytes) {
    bytes = fetch(`${import.meta.env.BASE_URL}${path}.mp3`).then((r) => {
      if (!r.ok) throw new Error(`voice ${r.status}`);
      return r.arrayBuffer();
    });
    loaded.set(path, bytes);
    bytes.catch(() => loaded.delete(path)); // 다음에 다시 받아 봅니다
  }
  return bytes;
}
const loadPack = (pack: number) => load(`voice/${packs[pack]}`);
/** 재생 버튼이 보이면 미리 받아 두어 누르자마자 들리게 합니다. */
export function preload(text: string) {
  const clip = clipFor(text);
  if (clip) loadPack(clip[0]).catch(() => {});
}

const canSynth = typeof window !== 'undefined' && 'speechSynthesis' in window;
// 일부 브라우저는 음성 목록을 늦게 불러오므로 미리 요청해 둡니다.
if (canSynth) speechSynthesis.getVoices();

/** 자연스러운 순서. 고품질 음성이 깔려 있으면 먼저 씁니다. */
const BEST = [/natural/i, /premium/i, /enhanced/i, /google us/i, /\b(ava|zoe|allison|evan|nathan|joelle|noelle|susan)\b/i, /samantha/i, /aria|jenny/i];
/** 애플 기기의 장난용·구형 로봇 음성 */
const ROBOTS = /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|kathy|ralph|eddy|flo\b|grandma|grandpa|reed|rocko|sandy|shelley/i;
export function pickVoice<V extends { name: string; lang: string }>(all: V[]): V | undefined {
  const voices = all.filter((v) => v.lang.replace('_', '-') === 'en-US' && !ROBOTS.test(v.name));
  return BEST.map((like) => voices.find((v) => like.test(v.name))).find(Boolean) ?? voices[0];
}

const player = typeof Audio === 'undefined' ? null : new Audio();
if (player) {
  // 아이폰은 누른 순간에 한 번 소리를 낸 재생기만 나중에 스스로 말할 수 있게 해 줍니다.
  const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
  addEventListener('click', () => {
    if (!player.src) {
      player.src = SILENCE;
      player.play().catch(() => {});
    }
    if (canSynth) {
      const hush = new SpeechSynthesisUtterance(' ');
      hush.volume = 0;
      speechSynthesis.speak(hush);
    }
  }, { once: true, capture: true });
}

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
  stopSpeaking();
  // 취소된 이전 문장의 이벤트가 새 문장의 상태를 지우지 않도록 확인합니다.
  const mine = { text, rate };
  const current = () => speaking === mine;
  const done = () => { if (current()) setSpeaking(null); };
  setSpeaking(mine);

  const clip = clipFor(text);
  if (!clip || !player) return synthesize(text, rate, done);
  const [pack, start, length] = clip;
  loadPack(pack)
    .then((bytes) => { if (current()) return playBytes(bytes.slice(start, start + length), rate, done); })
    .catch(() => { if (current()) synthesize(text, rate, done); });
}

function playBytes(bytes: ArrayBuffer, rate: number, done: () => void, from = 0): Promise<void> {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' }));
  const audio = player!;
  audio.onended = () => { URL.revokeObjectURL(url); done(); };
  audio.ontimeupdate = null;
  audio.src = url;
  audio.preservesPitch = true;
  audio.playbackRate = rate;
  if (from) audio.currentTime = from;
  return audio.play();
}

/** 레슨을 여는 말 강의. from초부터 틀고, 지금 몇 초인지 알려 줍니다. 멈추기는 stopSpeaking입니다. */
export async function playTalk(file: string, from: number, onTime: (seconds: number) => void, onEnd: () => void): Promise<void> {
  if (!player) return;
  stopSpeaking();
  const mine = { text: `talk/${file}`, rate: NORMAL };
  setSpeaking(mine);
  try {
    const bytes = await load(mine.text);
    if (speaking !== mine) return;
    const playing = playBytes(bytes, NORMAL, () => { if (speaking === mine) { setSpeaking(null); onEnd(); } }, from);
    player.ontimeupdate = () => { if (speaking === mine) onTime(player.currentTime); };
    await playing;
  } catch (error) {
    if (speaking !== mine) return; // 다른 소리를 틀어서 끊긴 것
    setSpeaking(null);
    throw error;
  }
}

/** 기기에 들어 있는 목소리로 읽기 */
function synthesize(text: string, rate: number, done: () => void) {
  if (!canSynth) return done();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  u.rate = rate;
  const voice = pickVoice(speechSynthesis.getVoices());
  if (voice) u.voice = voice;
  u.onend = done;
  u.onerror = done;
  speechSynthesis.speak(u);
}

export function stopSpeaking() {
  // 이미 조용할 때는 소리 장치를 건드리지 않습니다. (아이폰에서 마이크가 먹통이 되는 계기)
  if (player && !player.paused) player.pause();
  if (canSynth && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel();
  if (speaking) setSpeaking(null);
}

/** 성공을 진동으로도 알립니다. 지원하지 않는 기기(iOS 등)에서는 아무 일도 하지 않습니다. */
export const buzz = () => void navigator.vibrate?.(20);
