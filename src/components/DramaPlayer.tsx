import { useEffect, useState } from 'react';
import { SCENES } from '../data/drama';
import { stopSpeaking } from '../lib/speech';
import { baseOf, formsOf } from '../lib/verbs';
import Beats from './Beats';
import PlayerHeader from './PlayerHeader';
import RetryRow from './RetryRow';
import { SwitchRow } from './ui';
import { useStore } from '../store';

const STAGES = [
  { label: '1단계', name: '한영 자막', how: '한글과 영어를 같이 보며 장면을 이해해요.' },
  { label: '2단계', name: '영문 자막 + 동사 활용', how: '영어만 보며, 동사가 어떻게 모양을 바꾸는지 살펴요.' },
  { label: '3단계', name: '무자막 쉐도잉', how: '글자 없이 소리만 듣고 바로 따라 말해요.' },
];

/** 미드 학습 로드맵: 같은 장면을 자막을 줄여 가며 세 번 */
export default function DramaPlayer({ onClose, backLabel }: { onClose: () => void; backLabel: string }) {
  const { state, setSettings } = useStore();
  const [stage, setStage] = useState(0);
  const [scene, setScene] = useState(0);
  useEffect(() => stopSpeaking, []);
  return (
    <main className="pt-safe flex min-h-0 flex-1 flex-col">
      <PlayerHeader label="로드맵" done={stage + 1} total={3} onClose={onClose} />
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
        <h1 className="text-2xl font-extrabold">미드 학습 로드맵</h1>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {STAGES.map((s, i) => (
            <button key={s.label} aria-pressed={i === stage} onClick={() => setStage(i)} className={`press min-h-20 min-w-0 rounded-2xl border p-2 text-center text-sm font-bold leading-tight ${i === stage ? 'border-ink bg-ink text-surface' : 'border-edge bg-surface'}`}>
              <span className="mb-1 block text-xs">{s.label}</span>{s.name}
            </button>
          ))}
        </div>
        <p className="mt-2 text-sub">{STAGES[stage].how}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {SCENES.map((s, i) => <button key={s.id} aria-pressed={i === scene} onClick={() => setScene(i)} className={`btn min-w-0 flex-1 border px-3 text-sm ${i === scene ? 'border-ink bg-ground' : 'border-edge bg-surface'}`}>{s.title}</button>)}
        </div>
        {stage < 2 && <SwitchRow label="전반부 가속화 표시" checked={state.settings.accent} onChange={(accent) => setSettings({ accent })} />}
        <ol className="mt-3 space-y-3">
          {SCENES[scene].lines.map((l, i) => {
            const f = formsOf(baseOf(l.verb) ?? l.verb);
            return (
              <li key={`${scene}-${i}`} className="card">
                <p className="text-sm font-bold text-sub">{l.who}{stage === 2 && ` · 대사 ${i + 1}`}</p>
                {stage < 2 && <p className="mt-1 text-lg font-bold leading-snug"><Beats text={l.en} /></p>}
                {stage === 0 && <p className="text-sub">{l.ko}</p>}
                {stage === 1 && <p lang="en" className="mt-1 text-sm font-semibold text-banana-deep">{[f.base, f.past, f.pp, f.ing].join(' · ')}</p>}
                <RetryRow key={stage} text={l.en} blind={stage === 2} />
              </li>
            );
          })}
        </ol>
      </div>
      <div className="pb-safe border-t border-line bg-surface px-5 pt-3">
        <button className="btn-main mb-3 w-full" onClick={() => (stage < 2 ? setStage(stage + 1) : onClose())}>{stage < 2 ? `다음: ${STAGES[stage + 1].name}` : backLabel}</button>
      </div>
    </main>
  );
}
