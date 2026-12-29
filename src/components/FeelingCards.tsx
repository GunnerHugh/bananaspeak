import { useState } from 'react';
import type { FeelingKey } from '../types';
import { SpeedButtons } from './ui';

const LIGHTS = [
  { label: '스케줄', form: '현재', rate: '100%', en: 'The train leaves at six.', ko: '기차는 6시에 떠나.', why: '표에 적힌 일. 내 마음과 상관없이 그 시간에 일어나요.' },
  { label: '확정 준비', form: 'ing', rate: '90%', en: "I'm leaving at six.", ko: '나 6시에 떠나.', why: '표도 끊고 짐도 쌌어요. 이미 움직이기 시작한 느낌이에요.' },
  { label: '계획 의도', form: 'gonna', rate: '60%', en: "I'm gonna leave at six.", ko: '나 6시에 떠날 거야.', why: '마음은 먹었지만 아직 바뀔 수 있어요.' },
  { label: '즉흥 의지', form: 'will', rate: '방금', en: "Okay, I'll leave now.", ko: '알았어, 지금 갈게.', why: '말하는 이 순간 막 정했어요. 준비된 건 없어요.' },
];

/** 확실성 4단 신호등: 같은 '떠난다'를 확실한 정도에 따라 비교 */
export function CertaintyLight() {
  const [at, setAt] = useState(0);
  const now = LIGHTS[at];
  return (
    <section className="rounded-2xl border border-line bg-surface p-3" aria-label="확실성 신호등">
      <h2 className="font-extrabold">확실성 신호등</h2>
      <div className="mt-2 grid grid-cols-[repeat(auto-fit,minmax(4.1rem,1fr))] gap-1.5">
        {LIGHTS.map((l, i) => (
          <button key={l.form} type="button" aria-pressed={i === at} onClick={() => setAt(i)}
            className={`press min-h-16 min-w-0 rounded-xl border px-0.5 py-1.5 text-center text-xs font-bold leading-tight ${i === at ? 'border-ink bg-ink text-surface' : 'border-edge bg-surface'}`}>
            <span className="block text-sm">{l.rate}</span>{l.label}<span className="block break-words">({l.form})</span>
          </button>
        ))}
      </div>
      <div aria-live="polite" className="mt-3">
        <p lang="en" className="text-lg font-bold">{now.en}</p>
        <p className="text-sub">{now.ko}</p>
        <p className="mt-1 leading-relaxed">{now.why}</p>
      </div>
      <div className="mt-2 flex flex-wrap gap-2"><SpeedButtons text={now.en} /></div>
    </section>
  );
}

const PAIRS = [
  { ko: '화', change: ['I got angry.', '나 화났어. (그 순간)'], state: ['I am angry.', '나 화나 있어.'] },
  { ko: '결혼', change: ['I got married in May.', '나 5월에 결혼했어.'], state: ['I am married.', '나 결혼한 사람이야.'] },
  { ko: '기상', change: ['I got up at six.', '나 6시에 일어났어.'], state: ['I am up.', '나 깨어 있어.'] },
  { ko: '준비', change: ["I'm getting ready.", '나 준비하는 중이야.'], state: ["I'm ready.", '나 준비됐어.'] },
  { ko: '도착', change: ["We're getting there.", '우리 가까워지고 있어.'], state: ["We're there.", '우리 도착해 있어.'] },
];

/** 변화 순간(get) ↔ 바뀐 상태(be) */
export function GetBeSwitch() {
  const [pair, setPair] = useState(0);
  const [state, setState] = useState(false);
  const [en, ko] = PAIRS[pair][state ? 'state' : 'change'];
  return (
    <section className="rounded-2xl border border-line bg-surface p-3" aria-label="get과 be 전환">
      <h2 className="font-extrabold">변화 순간 ↔ 바뀐 상태</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        {PAIRS.map((p, i) => (
          <button key={p.ko} type="button" aria-pressed={i === pair} onClick={() => setPair(i)} className={`btn min-w-12 border px-3 text-sm ${i === pair ? 'border-ink bg-ground' : 'border-edge bg-surface'}`}>{p.ko}</button>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {['변화 순간 get', '바뀐 상태 be'].map((label, i) => (
          <button key={label} type="button" aria-pressed={state === (i === 1)} onClick={() => setState(i === 1)} className={`btn min-w-0 border px-2 ${state === (i === 1) ? 'border-ink bg-ink text-surface' : 'border-edge bg-surface'}`}>{label}</button>
        ))}
      </div>
      <div aria-live="polite" className="mt-3">
        <p lang="en" className="text-lg font-bold">{en}</p>
        <p className="text-sub">{ko}</p>
      </div>
      <div className="mt-2 flex flex-wrap gap-2"><SpeedButtons text={en} /></div>
    </section>
  );
}

/** 감각마다 딸린 비교 카드. 없으면 아무것도 그리지 않습니다. */
export default function FeelingCard({ of }: { of?: FeelingKey }) {
  return of === 'certainty' ? <CertaintyLight /> : of === 'get_be' ? <GetBeSwitch /> : null;
}
