import type { ReactNode } from 'react';
import type { Line } from '../types';
import { SpeakButton } from './ui';

interface Props { title: string; note: string; missed: Line[]; missedTitle?: string; children: ReactNode }

/** 훈련 결과: 점수와 다시 볼 문장 */
export default function Finish({ title, note, missed, missedTitle = '다시 볼 문장', children }: Props) {
  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
        <div className="rounded-3xl bg-banana px-5 py-7 text-banana-on" role="status">
          <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
          <p className="mt-2">{note}</p>
        </div>
        {missed.length > 0 && (
          <section className="pt-6">
            <h2 className="text-xl font-extrabold">{missedTitle}</h2>
            <ul className="mt-2 divide-y divide-line">
              {missed.map((m, i) => (
                <li key={i} className="flex items-center gap-3 py-3">
                  <div className="min-w-0 flex-1"><p className="text-sm text-sub">{m.ko}</p><p lang="en" className="mt-0.5 text-lg font-semibold">{m.en}</p></div>
                  <SpeakButton text={m.en} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      <div className="pb-safe border-t border-line bg-surface px-5 pt-3"><div className="mb-3 flex flex-wrap gap-2">{children}</div></div>
    </>
  );
}
