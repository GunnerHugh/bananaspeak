import { Check, Crown, Flame, Lock, Play, Settings, Swords, Target, Timer, TrainFront, Tv, Wheat, Zap } from 'lucide-react';
import logo from '../assets/logo.svg?inline';
import { DIAGNOSTICS } from '../data/diagnostics';
import { remedyFor } from '../data/weakness';
import { getFeelingByKey, PHASE_META } from '../data/feelingMap';
import { LESSONS, PATH } from '../data/lessons';
import { REVIEWS } from '../data/reviews';
import { currentStreak, todayCount, topWeak } from '../lib/storage';
import { useStore } from '../store';
import type { Lesson, Review } from '../types';
import { useFeedback } from './Feedback';
import PhaseSectionList from './PhaseSectionList';
import { bestOf } from './ArenaPlayer';
import { DECKS } from './Training';
import { GoalBar, SwitchRow } from './ui';

const STAGE_TOTAL = DIAGNOSTICS.reduce((n, d) => n + d.stages.length, 0);

const TRAININGS = [
  { id: 'vary', label: '2초 변주', note: '긍정·부정·질문 6단', icon: Timer },
  { id: 'nouns', label: '셀까 말까', note: '명사 1초 퀴즈', icon: Wheat },
  { id: 'drama', label: '미드 로드맵', note: '자막 줄이기 3단계', icon: Tv },
  { id: 'cards', label: '요점 카드', note: '1분짜리 8장', icon: Zap },
] as const;

interface Props {
  onStart: (l: Lesson) => void;
  onBoss: (r: Review) => void;
  onTrain: (id: string) => void;
  onSettings: () => void;
}

export default function Home({ onStart, onBoss, onTrain, onSettings }: Props) {
  const { state, setSettings } = useStore();
  const { snack } = useFeedback();
  const { quiet, dailyGoal } = state.settings;
  // 하다 만 레슨이 있으면 그것부터, 없으면 아직 안 한 첫 레슨
  const open = PATH.filter((l) => !state.completedDays.includes(l.day));
  const current = open.find((l) => l.day === state.resume?.day) ?? open[0];
  const nextBoss = REVIEWS.find((r) => !state.passedReviews.includes(r.id));
  const weak = topWeak(state);
  const remedy = weak.length ? remedyFor(weak[0]) : null;
  /** 그 단계 레슨을 다 마쳐야 권하는 보스전 */
  const ready = (r: Review) => !open.some((l) => l.phaseId === r.phaseId);
  const boss = nextBoss ?? REVIEWS[REVIEWS.length - 1];
  const streak = currentStreak(state);
  const resume = current && state.resume?.day === current.day ? state.resume : null;

  const hero = current
    ? {
        badge: getFeelingByKey(current.feelingKey)?.cueBadge ?? '',
        title: `Day ${current.day} · ${current.target_pattern}`,
        detail: resume ? (resume.step === 'drill' ? `드릴 ${resume.drill + 1}번째 문장부터` : 'AI 롤플레잉부터') : current.title,
        action: resume ? '이어서 하기' : '바로 시작하기',
        run: () => onStart(current),
      }
    : {
        badge: '패턴 7개 종합',
        title: `보스전 · ${boss.title}`,
        detail: nextBoss ? '배운 패턴 7개를 한 대화에서 써보세요' : '32일을 모두 끝냈어요. 한 번 더 도전해 보세요',
        action: nextBoss ? '바로 시작하기' : '다시 도전하기',
        run: () => onBoss(boss),
      };

  const cleared = DIAGNOSTICS.reduce((n, d) => n + bestOf(state.arena, d), 0);

  const openBoss = (r: Review) =>
    !ready(r)
      ? snack({ text: `${PHASE_META[r.phaseId].title.split('.')[0]}를 마친 뒤가 좋아요`, action: { label: '그래도 하기', run: () => onBoss(r) } })
      : onBoss(r);

  return (
    <div className="px-5 pb-8">
      <header className="flex min-h-16 items-center gap-2">
        <img src={logo} alt="" className="h-8 w-8 rounded-lg" />
        <h1 className="mr-auto min-w-0 text-lg font-extrabold tracking-tight">BananaSpeak</h1>
        <span className="flex items-center gap-1 font-bold tabular-nums" role="img" aria-label={`연속 학습 ${streak}일`}>
          <Flame size={22} className={streak ? 'fill-banana text-banana-deep' : 'text-sub'} aria-hidden />
          {streak}
        </span>
        <button className="icon-btn -mr-2" onClick={onSettings} aria-label="설정 열기">
          <Settings size={22} aria-hidden />
        </button>
      </header>

      <div className="card py-0">
        <GoalBar count={todayCount(state)} goal={dailyGoal} />
        <SwitchRow
          label="조용한 모드"
          description={quiet ? '타이핑으로 연습해요' : undefined}
          icon={<TrainFront size={22} className="shrink-0" aria-hidden />}
          checked={quiet}
          onChange={(v) => setSettings({ quiet: v })}
          className="border-t border-line"
        />
      </div>

      <button onClick={hero.run} className="press mt-4 block w-full rounded-3xl bg-banana p-6 text-left text-banana-on shadow-lg">
        <span className="mb-2 inline-block rounded-full bg-banana-on px-3 py-1 text-sm font-bold text-white">{hero.badge}</span>
        <span className="block text-2xl font-extrabold leading-snug tracking-tight">{hero.title}</span>
        <span className="mt-1 block">{hero.detail}</span>
        <span className="mt-6 flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-banana-on text-lg font-bold text-white">
          <Play size={20} className="fill-current" aria-hidden /> {hero.action}
        </span>
      </button>

      {remedy && (
        <button onClick={() => ('lesson' in remedy ? onStart(remedy.lesson) : onTrain(`arena:${remedy.arena}`))} className="press mt-3 flex min-h-14 w-full items-center gap-3 rounded-2xl border border-ink bg-surface px-4 py-2 text-left">
          <Target size={22} className="shrink-0 text-coral" aria-hidden />
          <span className="min-w-0 flex-1"><b className="block">내가 자꾸 피하는 약점 1개 정복하기</b><span className="block break-words text-sm text-sub">{remedy.label}</span></span>
        </button>
      )}

      <h2 className="mb-2 mt-8 text-lg font-extrabold">특화 훈련</h2>
      <button onClick={() => onTrain('arena')} className="press flex min-h-16 w-full items-center gap-3 rounded-2xl bg-ink p-4 text-left text-surface">
        <Swords size={26} className="shrink-0" aria-hidden />
        <span className="min-w-0 flex-1"><b className="block">자가진단 아레나 (A vs B)</b><span className="block text-sm">3초 → 2초 → 1초, 8세트</span></span>
        <span className="font-bold tabular-nums" role="img" aria-label={`전체 ${STAGE_TOTAL}단계 중 ${cleared}단계 통과`}>{cleared}/{STAGE_TOTAL}</span>
      </button>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {TRAININGS.map(({ id, label, note, icon: Icon }) => (
          <button key={id} onClick={() => onTrain(id)} className="card press min-w-0 text-left">
            <Icon size={22} aria-hidden /><b className="mt-1 block">{label}</b><span className="block text-sm text-sub">{note}</span>
          </button>
        ))}
      </div>
      <h3 className="mb-2 mt-5 font-extrabold">퀵 루프</h3>
      <ul className="flex flex-wrap gap-2">
        {DECKS.map((d) => <li key={d.id}><button className="btn border border-edge bg-surface px-3 text-sm" onClick={() => onTrain(`deck:${d.id}`)}>{d.title}</button></li>)}
      </ul>

      <h2 className="mb-2 mt-8 text-lg font-extrabold">32일 커리큘럼</h2>
      <div>
        <PhaseSectionList lessons={LESSONS} current={current?.phaseId ?? 'phase1'} completedDays={state.completedDays} onSelectLesson={onStart} />
      </div>

      <h2 className="mb-2 mt-8 flex items-center gap-2 text-lg font-extrabold"><Crown size={20} aria-hidden /> 단계별 보스전</h2>
      <ul className="space-y-3">
        {REVIEWS.map((r) => (
          <li key={r.id}>
            <button onClick={() => openBoss(r)} className="card press flex w-full items-center gap-3 text-left">
              <span className="flex-1">
                <span className="block font-bold">{PHASE_META[r.phaseId].rankBadge.split(' · ')[0]} · {r.title}</span>
                <span className="block text-sm text-sub">
                  패턴 {r.target_patterns.length}개 중 {r.min_pass_count}개 쓰면 통과
                </span>
              </span>
              {state.passedReviews.includes(r.id) ? (
                <Check size={20} strokeWidth={3} className="text-leaf" aria-label="통과" />
              ) : !ready(r) ? (
                <Lock size={16} className="text-sub" aria-label="이 단계를 마친 뒤 추천" />
              ) : (
                <Play size={18} className="fill-current" aria-hidden />
              )}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
