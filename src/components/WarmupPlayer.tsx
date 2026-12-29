import { useEffect, useState } from 'react';
import { LESSONS } from '../data/lessons';
import { stopSpeaking } from '../lib/speech';
import { warmupItems } from '../lib/storage';
import { useStore } from '../store';
import DrillStep from './DrillStep';
import PlayerHeader from './PlayerHeader';

/** 최근 10개 레슨에서 뽑은 5문장. 본 문장은 뒤로 밀려 다음에는 다른 문장이 나옵니다. */
export default function WarmupPlayer({ onClose, backLabel }: { onClose: () => void; backLabel: string }) {
  const { state, warmed } = useStore();
  const [items] = useState(() => warmupItems(state, LESSONS));
  const [at, setAt] = useState(0);
  const item = items[at];
  useEffect(() => stopSpeaking, [at]);
  return (
    <main className="pt-safe flex min-h-0 flex-1 flex-col">
      <PlayerHeader label="워밍업" done={at} total={items.length || 1} onClose={onClose} />
      {item ? (
        <DrillStep key={item.drill.id} drill={item.drill} feelingKey={item.key} index={at} total={items.length}
          nextLabel={at + 1 < items.length ? '다음 문장' : '워밍업 끝내기'} onNext={() => { warmed(item.drill.id); setAt(at + 1); }} />
      ) : (
        <div className="grid flex-1 place-content-center px-8 text-center">
          <h1 className="text-2xl font-extrabold">{items.length ? '입이 풀렸어요!' : '아직 복습할 레슨이 없어요'}</h1>
          <p className="mb-6 mt-2 text-sub">{items.length ? `지난 표현 ${items.length}개를 다시 꺼냈어요.` : '레슨을 하나 끝내면 여기에 문장이 쌓여요.'}</p>
          <button className="btn-main" onClick={onClose}>{backLabel}</button>
        </div>
      )}
    </main>
  );
}
