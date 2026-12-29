import { todayCount } from '../lib/storage';
import { useStore } from '../store';
import type { MissionPattern, TutorResponse } from '../types';
import { diffWords } from '../lib/diff';
import CorrectionCard from './CorrectionCard';
import { GoalBar, SpeakButton } from './ui';

interface Props {
  eyebrow: string;
  title: string;
  summary: string;
  turns: TutorResponse[];
  /** 보스전에서 못 쓴 패턴 */
  missing?: MissionPattern[];
  onClose: () => void;
}

export default function Report({ eyebrow, title, summary, turns, missing = [], onClose }: Props) {
  const fixes = turns.filter((t) => !t.is_correct);
  // 이미 통과했지만 더 원어민다워질 수 있는 문장 하나
  const better = (t: TutorResponse) => t.is_correct && t.native_upgrade !== '' && diffWords(t.user_original, t.native_upgrade).score < 1;
  const upgrade = turns.find((t) => better(t) && t.error_type === 'nuance') ?? turns.find(better);
  const good = turns.filter((t) => t.is_correct && t.pattern_used && t !== upgrade);
  const { state } = useStore();
  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto pb-6">
        <div className="mx-5 rounded-3xl bg-banana px-5 py-7 text-banana-on">
          <p className="font-bold">{eyebrow}</p>
          <h1 className="mt-1 text-3xl font-extrabold leading-tight tracking-tight">
            {title}
          </h1>
          <p className="mt-3">{summary}</p>
        </div>
        <div className="card mx-5 mt-3 py-0">
          <GoalBar count={todayCount(state)} goal={state.settings.dailyGoal} />
        </div>

        {upgrade && (
          <section className="px-5 pt-7">
            <h2 className="text-xl font-extrabold">아쉬운 턴 1개 업그레이드</h2>
            <p className="mt-1 text-sub">잘 통과한 말이에요. 한 끗만 바꿔 다시 말해보세요.</p>
            <p lang="en" className="mb-3 mt-3 text-lg font-semibold">{upgrade.user_original}</p>
            <CorrectionCard r={upgrade} />
          </section>
        )}

        {fixes.length > 0 && (
          <section className="px-5 pt-7">
            <h2 className="text-xl font-extrabold">다듬은 문장</h2>
            <p className="mb-4 mt-1 text-sub">원어민 문장을 듣고 따라 말해보세요. 오답노트에도 저장했어요.</p>
            <div className="space-y-4">{fixes.map((r, i) => <CorrectionCard key={i} r={r} />)}</div>
          </section>
        )}

        {missing.length > 0 && (
          <section className="px-5 pt-7">
            <h2 className="text-xl font-extrabold">다음엔 이 패턴도</h2>
            <ul className="mt-2 divide-y divide-line">
              {missing.map((p) => (
                <li key={p.key} className="flex items-center gap-3 py-3">
                  <div className="flex-1">
                    <p className="text-sm text-sub">{p.trigger_ko}</p>
                    <p lang="en" className="mt-0.5 text-lg font-semibold">{p.sample}</p>
                  </div>
                  <SpeakButton text={p.sample} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {good.length > 0 && (
          <section className="px-5 pt-7">
            <h2 className="text-xl font-extrabold">잘 말한 문장</h2>
            <ul className="mt-2 divide-y divide-line">
              {good.map((r, i) => (
                <li key={i} className="flex items-center gap-3 py-3">
                  <p lang="en" className="flex-1 text-lg font-semibold">{r.native_upgrade || r.user_original}</p>
                  <SpeakButton text={r.native_upgrade || r.user_original} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      <div className="pb-safe border-t border-line bg-surface px-5 pt-3">
        <button className="btn-main mb-3 w-full" onClick={onClose}>홈으로</button>
      </div>
    </>
  );
}
