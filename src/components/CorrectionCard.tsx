import { Volume2 } from 'lucide-react';
import { getFeelingByKey } from '../data/feelingMap';
import { sameSentence } from '../lib/patterns';
import type { TutorResponse } from '../types';
import FeelingCard from './FeelingCards';
import RetryRow from './RetryRow';
import { After, Before } from './WordDiff';

/** 교정 카드. 맞은 문장이라도 더 자연스러운 표현이 있으면 그 부분만 보여 줍니다. */
export default function CorrectionCard({ r }: { r: TutorResponse }) {
  const fixed = !r.is_correct;
  const key = getFeelingByKey(r.feeling_key ?? r.matched_patterns[0])?.key;
  const upgraded = !sameSentence(r.corrected, r.native_upgrade);
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface">
      {fixed && (
        <div className="bg-coral-soft px-4 py-3">
          <p className="text-xs font-bold text-coral">내가 말한 문장</p>
          <p lang="en" className="mt-0.5"><Before said={r.user_original} fixed={r.corrected} /></p>
        </div>
      )}
      {fixed && upgraded && (
        <div className="bg-leaf-soft px-4 py-3">
          <p className="text-xs font-bold text-leaf">교정 문장</p>
          <p lang="en" className="mt-0.5 font-semibold"><After said={r.user_original} fixed={r.corrected} /></p>
        </div>
      )}
      <div className="bg-banana-soft px-4 py-3">
        <p className="text-xs font-bold">{fixed ? '원어민은 이렇게 툭 던져요' : '더 자연스럽게'}</p>
        <p lang="en" className="mt-0.5 text-lg font-extrabold leading-snug">
          {fixed && !upgraded ? <After said={r.user_original} fixed={r.native_upgrade} /> : r.native_upgrade}
        </p>
        {r.speaking_tip && (
          <p className="mt-2 flex gap-2 text-[0.9375rem] leading-relaxed">
            <Volume2 size={17} className="mt-1 shrink-0" aria-hidden /> {r.speaking_tip}
          </p>
        )}
        <RetryRow key={r.native_upgrade} text={r.native_upgrade} accept={[r.corrected]} />
      </div>
      <div className="space-y-2 px-4 py-3 text-[0.9375rem] leading-relaxed">
        {key && (fixed || r.feeling_key) && <p className="font-bold">{getFeelingByKey(key)?.cueBadge}</p>}
        <p>{r.korean_explanation}</p>
        <FeelingCard of={r.feeling_key} />
      </div>
    </div>
  );
}
