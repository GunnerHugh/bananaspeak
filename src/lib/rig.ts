/*
 * 마이크와 소리 장치를 한 번만 열어 두고 계속 씁니다.
 * 아이폰 사파리는 마이크를 닫았다 다시 열면 무음만 줄 때가 있어, 말할 때마다 여닫지 않습니다.
 * 말하는 중이 아닐 때 들어온 소리는 듣지도 저장하지도 않고 버립니다.
 */

interface Rig {
  context: AudioContext;
  stream?: MediaStream;
  node?: ScriptProcessorNode;
  openedAt: number;
  /** 진짜 소리(0이 아닌 값)가 마지막으로 들어온 때 */
  aliveAt: number;
}
type Sink = (block: Float32Array, rate: number, live: boolean) => void;

/** 쓰지 않은 지 이만큼 지나면 마이크를 놓습니다. */
const IDLE_MS = 120_000;
/** 이만큼 무음만 오면 마이크가 죽은 것 */
const DEAD_MS = 1500;
const MAX_REOPENS = 2;

let rig: Rig | null = null;
let sink: Sink | null = null;
let onFail: ((e: Error) => void) | null = null;
let idle: ReturnType<typeof setTimeout> | undefined;
const seen = { opens: 0, blocks: 0, peak: 0 };

export function closeRig() {
  clearTimeout(idle);
  const old = rig;
  rig = null;
  if (!old) return;
  if (old.node) old.node.onaudioprocess = null;
  old.node?.disconnect();
  old.stream?.getTracks().forEach((t) => t.stop());
  if (old.context.state !== 'closed') void old.context.close();
}

function openRig() {
  closeRig();
  const context = new AudioContext();
  const mine: Rig = { context, openedAt: 0, aliveAt: 0 };
  rig = mine;
  seen.opens++;
  void context.resume();
  // 울림 제거를 켜면 아이폰이 통화용 소리 장치로 바꿔서 튜터 목소리가 작아지고 마이크가 자주 끊깁니다.
  navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false } }).then(
    (stream) => {
      if (rig !== mine) return stream.getTracks().forEach((t) => t.stop());
      mine.stream = stream;
      mine.openedAt = performance.now();
      void context.resume(); // 권한을 묻는 동안 멈췄을 수 있습니다
      const node = (mine.node = context.createScriptProcessor(4096, 1, 1));
      node.onaudioprocess = (e) => {
        const input = e.inputBuffer.getChannelData(0);
        const live = input.some((v) => v !== 0);
        if (live) mine.aliveAt = performance.now();
        if (!sink) return;
        seen.blocks++;
        for (const v of input) if (v > seen.peak) seen.peak = v;
        sink(input.slice(), context.sampleRate, live);
      };
      context.createMediaStreamSource(stream).connect(node);
      node.connect(context.destination);
    },
    (e: Error) => {
      if (rig !== mine) return;
      closeRig();
      onFail?.(e);
    },
  );
}

/** 여는 중이거나, 방금까지 진짜 소리가 들어온 마이크 */
const healthy = () => rig !== null && (!rig.openedAt || performance.now() - Math.max(rig.openedAt, rig.aliveAt) < 1000);
export const micAlive = () => rig !== null && rig.aliveAt > 0 && performance.now() - rig.aliveAt < 1000;

const rest = () => {
  clearTimeout(idle);
  idle = setTimeout(closeRig, IDLE_MS);
};
/** 곧 말할 차례일 때, 누른 순간에 미리 열어 둡니다. 아이폰은 누르지 않으면 소리 장치를 켜 주지 않습니다. */
export function warmRig() {
  if (sink) return;
  if (healthy()) void rig!.context.resume();
  else openRig();
  rest();
}

/** 누른 순간에 바로 불러야 합니다. 돌려받은 함수를 부르면 듣기를 멈춥니다. (마이크는 잠시 열어 둡니다) */
export function listenRig(onBlock: Sink, onReopen: () => void, onError: (e: Error) => void): () => void {
  clearTimeout(idle);
  let reopens = 0;
  Object.assign(seen, { opens: 0, blocks: 0, peak: 0 });
  const mine: Sink = (block, rate, live) => onBlock(block, rate, live || reopens === MAX_REOPENS);
  sink = mine;
  onFail = onError;
  if (healthy()) void rig!.context.resume();
  else openRig();
  const watch = setInterval(() => {
    // 권한을 묻는 중(openedAt 0)이면 기다립니다.
    if (rig && !rig.openedAt) return;
    if (rig && performance.now() - Math.max(rig.openedAt, rig.aliveAt) < DEAD_MS) return;
    if (reopens === MAX_REOPENS) return;
    reopens++;
    onReopen();
    if (sink === mine) openRig();
  }, 250);
  return () => {
    clearInterval(watch);
    if (sink !== mine) return;
    sink = null;
    onFail = null;
    rest();
  };
}

/** 마이크가 안 될 때 화면에 보여 주는 점검 내용 */
export function rigReport(): string {
  const track = rig?.stream?.getTracks()[0];
  return [
    `마이크 ${track ? track.readyState + (track.muted ? '/muted' : '') : '없음'}`,
    `장치 ${rig?.context.state ?? '없음'}`,
    `연 횟수 ${seen.opens}`,
    `조각 ${seen.blocks}`,
    `소리 ${seen.peak.toFixed(3)}`,
  ].join(' · ');
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.hidden) closeRig(); });
  // 키보드의 받아쓰기도 마이크를 쓰므로 입력창을 누르면 양보합니다.
  document.addEventListener('focusin', (e) => {
    if (!sink && e.target instanceof HTMLElement && e.target.matches('input, textarea')) closeRig();
  });
}
