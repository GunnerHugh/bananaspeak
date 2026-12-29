import type { TutorResponse } from '../types';
import { SpeakButton } from './ui';

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export default function CorrectionCard({ r, hideOriginal = false }: { r: TutorResponse; hideOriginal?: boolean }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface">
      {!hideOriginal && (
        <div className="bg-coral-soft px-4 py-3">
          <p className="text-xs font-bold text-coral">내가 말한 문장</p>
          <p lang="en" className="mt-0.5">{r.user_original}</p>
        </div>
      )}
      {!same(r.corrected, r.native_upgrade) && (
        <div className="bg-leaf-soft px-4 py-3">
          <p className="text-xs font-bold text-leaf">교정 문장</p>
          <p lang="en" className="mt-0.5 font-semibold">{r.corrected}</p>
        </div>
      )}
      <div className="flex items-center gap-3 bg-banana-soft px-4 py-3">
        <div className="flex-1">
          <p className="text-xs font-bold">원어민은 이렇게</p>
          <p lang="en" className="mt-0.5 text-lg font-extrabold leading-snug">{r.native_upgrade}</p>
        </div>
        <SpeakButton text={r.native_upgrade} />
      </div>
      <div className="space-y-2 px-4 py-3 text-[0.9375rem] leading-relaxed">
        <p>{r.korean_explanation}</p>
        <p className="text-sub"><b className="text-ink">발음 팁</b> {r.speaking_tip}</p>
      </div>
    </div>
  );
}
