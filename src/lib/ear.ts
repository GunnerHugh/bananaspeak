import { useSyncExternalStore } from 'react';
import { IN_CLAUDE } from './claude';
import { EAR_CACHE, type FromWorker, type ToWorker } from './earFiles';
import { HEAR_RATE } from './moonshine';

/*
 * 기기 안에서 도는 영어 음성 인식.
 * 아이폰 사파리의 음성 인식은 한 번 쓰고 나면 두 번째부터 무음만 받는 버그가 있어(WebKit 326069),
 * 직접 녹음해서 글자로 바꿉니다. 용량이 커서 사용자가 받겠다고 할 때만 내려받습니다.
 */

export interface EarStatus {
  /** waking: 전에 받아 둔 것을 여는 중. 이때 녹음한 말은 다 열린 뒤에 받아 적습니다. */
  kind: 'none' | 'loading' | 'waking' | 'ready' | 'failed';
  percent: number;
}
const NONE: EarStatus = { kind: 'none', percent: 0 };
let status = NONE;
const listeners = new Set<() => void>();
const setStatus = (next: EarStatus) => { status = next; listeners.forEach((notify) => notify()); };

/** 아이폰 앱(xcode/ContentView.swift)은 아이폰 음성 인식을 직접 이어 주므로 따로 받을 필요가 없습니다. */
const IN_APP = typeof window !== 'undefined' && Boolean((window as { webkit?: { messageHandlers?: { mic?: unknown } } }).webkit?.messageHandlers?.mic);
const canHear = !IN_CLAUDE && !IN_APP && typeof window !== 'undefined' && 'caches' in window && 'Worker' in window && Boolean(navigator.mediaDevices?.getUserMedia);
/** 아이패드는 자신을 맥이라고 소개합니다. */
const IOS = typeof navigator !== 'undefined' && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

/** 전에 받아 두었는지 적어 두는 표시 */
const FLAG = 'bananaspeak:ear';
const flag = {
  get: () => { try { return localStorage.getItem(FLAG) === EAR_CACHE; } catch { return false; } },
  set: (on: boolean) => { try { if (on) localStorage.setItem(FLAG, EAR_CACHE); else localStorage.removeItem(FLAG); } catch { /* 저장이 막힌 브라우저 */ } },
};

let worker: Worker | null = null;
let lastId = 0;
const waiting = new Map<number, (text: string | null) => void>();

function openWorker() {
  if (worker) return;
  worker = new Worker(new URL('./earWorker.ts', import.meta.url), { type: 'module' });
  const fail = () => {
    worker?.terminate();
    worker = null;
    waiting.forEach((resolve) => resolve(null));
    waiting.clear();
    setStatus({ kind: 'failed', percent: 0 });
  };
  worker.onerror = fail;
  worker.onmessage = ({ data }: MessageEvent<FromWorker>) => {
    if (data.type === 'progress') setStatus({ kind: 'loading', percent: data.percent });
    else if (data.type === 'ready') { flag.set(true); setStatus({ kind: 'ready', percent: 100 }); }
    else if (data.type === 'failed') fail();
    else { waiting.get(data.id)?.(data.text); waiting.delete(data.id); }
  };
  send({ type: 'open', base: new URL(`${import.meta.env.BASE_URL}ear/`, document.baseURI).href });
}
const send = (message: ToWorker, transfer: Transferable[] = []) => worker?.postMessage(message, transfer);

export const ear = {
  available: canHear,
  /** 이 기기에 권할지 */
  suggested: canHear && IOS,
  install(saved = false) {
    setStatus({ kind: saved ? 'waking' : 'loading', percent: 0 });
    if (!saved) void navigator.storage?.persist?.().catch(() => {}); // 용량이 부족해도 먼저 지워지지 않게 부탁
    openWorker();
  },
  async remove() {
    worker?.terminate();
    worker = null;
    flag.set(false);
    setStatus(NONE);
    await caches.delete(EAR_CACHE);
  },
  hear(pcm: Float32Array): Promise<string | null> {
    if (!worker) return Promise.resolve(null);
    const id = ++lastId;
    return new Promise((resolve) => {
      waiting.set(id, resolve);
      send({ type: 'hear', id, pcm }, [pcm.buffer]);
    });
  },
};
if (canHear && flag.get()) ear.install(true);

export const useEar = () => useSyncExternalStore((notify) => { listeners.add(notify); return () => listeners.delete(notify); }, () => status);

/** 재생 속도가 다른 녹음을 16kHz로 맞춥니다. 구간 평균을 내서 잡음이 끼지 않게 합니다. */
export function resample(input: Float32Array, rate: number): Float32Array {
  const step = rate / HEAR_RATE;
  const out = new Float32Array(Math.floor(input.length / step));
  for (let i = 0; i < out.length; i++) {
    const from = Math.floor(i * step);
    const to = Math.max(from + 1, Math.floor((i + 1) * step));
    let sum = 0;
    for (let j = from; j < to; j++) sum += input[j];
    out[i] = sum / (to - from);
  }
  return out;
}

const PAUSE_S = 0.6; // 이만큼 조용하면 미리 받아 적기 시작
const DONE_S = 1.5; // 이만큼 조용하면 말이 끝난 것
const LONGEST_S = 25;
const PAD_S = 0.4;

/** 소리 크기로 말하는 중인지 가늠합니다. 주변 소음에 맞춰 기준이 올라갑니다. */
export function voiceMeter() {
  let noise = 0.01;
  return (block: Float32Array): boolean => {
    let sum = 0;
    for (const v of block) sum += v * v;
    const level = Math.sqrt(sum / block.length);
    const loud = level > Math.max(0.008, noise * 2.5);
    noise = level < noise ? Math.max(level, 0.001) : Math.min(noise * 1.05, 0.05);
    return loud;
  };
}

interface Listener {
  onStart(): void;
  /** 말소리가 처음 들린 때 */
  onVoice(): void;
  onText(text: string): void;
  /** 말이 끝나고 조용해졌을 때 */
  onSilence(): void;
  /** 녹음이 너무 길어졌을 때 */
  onFull(): void;
  onEnd(error?: string): void;
}

/** 누른 순간에 바로 불러야 합니다. 아이폰은 그때만 마이크와 소리 장치를 열어 줍니다. */
export function listenLocally(on: Listener) {
  const context = new AudioContext();
  void context.resume();
  const rate = context.sampleRate;
  const isLoud = voiceMeter();
  const blocks: Float32Array[] = [];
  let stream: MediaStream | undefined;
  let node: ScriptProcessorNode | undefined;
  let closed = false;
  let length = 0;
  let loudBlocks = 0;
  let first = -1;
  let last = 0;
  let draft: { upTo: number; text: Promise<string | null> } | undefined;

  const close = () => {
    closed = true;
    if (node) node.onaudioprocess = null;
    node?.disconnect();
    stream?.getTracks().forEach((t) => t.stop());
    if (context.state !== 'closed') void context.close();
  };
  const spoken = () => {
    const all = new Float32Array(length);
    let at = 0;
    for (const b of blocks) { all.set(b, at); at += b.length; }
    const from = first < 0 ? 0 : Math.max(0, first - PAD_S * rate);
    const to = first < 0 ? length : Math.min(length, last + PAD_S * rate);
    const cut = resample(all.subarray(from, to), rate);
    const pcm = new Float32Array(Math.max(cut.length, HEAR_RATE));
    pcm.set(cut);
    const peak = pcm.reduce((max, v) => Math.max(max, Math.abs(v)), 0);
    if (peak < 0.004) return null;
    for (let i = 0; i < pcm.length; i++) pcm[i] *= 0.6 / peak;
    return pcm;
  };
  const read = () => {
    const pcm = loudBlocks ? spoken() : null; // 무음을 받아 적으면 없는 말을 지어냅니다
    return pcm ? ear.hear(pcm) : Promise.resolve('');
  };

  navigator.mediaDevices.getUserMedia({ audio: true }).then(
    (opened) => {
      stream = opened;
      if (closed) return close();
      node = context.createScriptProcessor(4096, 1, 1);
      node.onaudioprocess = (e) => {
        if (closed) return;
        if (!blocks.length) on.onStart();
        const block = e.inputBuffer.getChannelData(0).slice();
        blocks.push(block);
        length += block.length;
        if (isLoud(block)) {
          loudBlocks++;
          if (first < 0 || loudBlocks < 3 && length - last > rate) { first = length - block.length; loudBlocks = 1; }
          last = length;
          if (loudBlocks === 3) on.onVoice();
          draft = undefined;
        }
        if (loudBlocks < 3) return;
        const quiet = (length - last) / rate;
        if (quiet > PAUSE_S && !draft) {
          const mine = (draft = { upTo: last, text: read() });
          void mine.text.then((text) => { if (draft === mine && text && !closed) on.onText(text); });
        }
        if (length / rate > LONGEST_S) on.onFull();
        else if (quiet > DONE_S) on.onSilence();
      };
      context.createMediaStreamSource(opened).connect(node);
      node.connect(context.destination);
    },
    (e: Error) => {
      if (closed) return;
      close();
      on.onEnd(e.name === 'NotAllowedError' ? 'not-allowed' : 'audio-capture');
    },
  );

  return {
    stop() {
      if (closed) return;
      const text = draft && draft.upTo === last ? draft.text : read();
      close();
      void text.then((t) => { if (t) on.onText(t); on.onEnd(t === null ? 'failed' : undefined); });
    },
    cancel: close,
  };
}
