import { useState } from 'react';
import { LIGHTS, PAIRS } from '../data/contrasts';
import type { FeelingKey } from '../types';
import { SpeedButtons } from './ui';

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
