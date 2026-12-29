import { PlayCircle } from 'lucide-react';
import { SHORTS } from '../data/shortsSeed';
import PlayerHeader from './PlayerHeader';
import { SpeakButton } from './ui';

/** 1분 요점 카드 8장 */
export default function QuickCards({ onClose, backLabel, onLesson }: { onClose: () => void; backLabel: string; onLesson?: (day: number) => void }) {
  return (
    <main className="pt-safe flex min-h-0 flex-1 flex-col">
      <PlayerHeader label="요점 카드" done={0} total={1} onClose={onClose} />
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
        <h1 className="text-2xl font-extrabold">1분 요점 카드</h1>
        <ul className="mt-4 space-y-3">
          {SHORTS.map((s) => (
            <li key={s.id} className="card">
              <h2 className="text-lg font-extrabold">{s.title}</h2>
              <p className="mt-1 leading-relaxed">{s.point}</p>
              <ul className="mt-2 divide-y divide-line border-t border-line">
                {s.lines.map((l) => (
                  <li key={l.en} className="flex items-center gap-3 py-2">
                    <span className="min-w-0 flex-1"><span lang="en" className="block font-bold">{l.en}</span><span className="block text-sm text-sub">{l.ko}</span></span>
                    <SpeakButton text={l.en} />
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-x-4">
                {onLesson && <button className="link-btn text-sm" onClick={() => onLesson(s.day)}>Day {s.day}에서 자세히</button>}
                {s.url && <a className="link-btn inline-flex items-center gap-1 text-sm" href={s.url} target="_blank" rel="noopener noreferrer"><PlayCircle size={16} aria-hidden /> 원본 보기</a>}
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div className="pb-safe border-t border-line bg-surface px-5 pt-3"><button className="btn-main mb-3 w-full" onClick={onClose}>{backLabel}</button></div>
    </main>
  );
}
