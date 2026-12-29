import { useState } from 'react';
import { FRAMES } from '../data/decks';
import { VARIATIONS, vary } from '../lib/verbs';
import RapidRun, { type RapidItem } from './RapidRun';

/** 뼈대 문장 하나를 두고, 2초마다 바뀌는 배지에 맞춰 여섯 모양으로 바꿔 말하기 */
export default function TwoSecondDrill({ onClose, backLabel }: { onClose: () => void; backLabel: string }) {
  const [at, setAt] = useState(0);
  const frame = FRAMES[at];
  const items = (): RapidItem[] =>
    [0, 1].flatMap(() => VARIATIONS.map((badge, i) => ({ badge, ko: frame.ko[i], en: vary(frame.who, frame.verb, frame.rest, badge) })));
  return (
    <RapidRun
      label="2초 변주"
      title="2초 변주 드릴"
      seconds={2}
      items={items}
      onClose={onClose}
      backLabel={backLabel}
      setup={
        <fieldset>
          <legend className="mb-2 font-bold">뼈대 문장</legend>
          <div className="space-y-2">
            {FRAMES.map((f, i) => (
              <button key={i} aria-pressed={i === at} onClick={() => setAt(i)} lang="en" className={`btn w-full justify-start border px-4 text-left ${i === at ? 'border-ink bg-ink text-surface' : 'border-edge bg-surface'}`}>
                {vary(f.who, f.verb, f.rest, '긍정')}
              </button>
            ))}
          </div>
        </fieldset>
      }
    />
  );
}
