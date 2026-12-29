import { Check, Crown, Flame, Lock, Play, Settings, TrainFront } from 'lucide-react';
import logo from '../assets/logo.svg?inline';
import { LESSONS } from '../data/lessons';
import { REVIEWS } from '../data/reviews';
import { currentStreak, todayCount } from '../lib/storage';
import { useStore } from '../store';
import type { Lesson, Review } from '../types';
import { useFeedback } from './Feedback';
import { GoalBar, SwitchRow } from './ui';

const bossName = (r: Review) => r.title.replace(/^.*?보스전:\s*/, '');

interface Props {
  onStart: (l: Lesson) => void;
  onBoss: (r: Review) => void;
  onSettings: () => void;
}

export default function Home({ onStart, onBoss, onSettings }: Props) {
  const { state, setSettings } = useStore();
  const { snack } = useFeedback();
  const { quiet, dailyGoal } = state.settings;
  const current = LESSONS.find((l) => !state.completedDays.includes(l.day));
  const nextBoss = REVIEWS.find((r) => !state.passedReviews.includes(r.id));
  const boss = nextBoss ?? REVIEWS[REVIEWS.length - 1];
  const streak = currentStreak(state);
  const resume = current && state.resume?.day === current.day ? state.resume : null;

  const hero = current
    ? {
        title: `Day ${current.day} · ${current.target_pattern}`,
        detail: resume ? (resume.step === 'drill' ? `드릴 ${resume.drill + 1}번째 문장부터` : 'AI 롤플레잉부터') : current.title,
        action: resume ? '이어서 하기' : '바로 시작하기',
        run: () => onStart(current),
      }
    : {
        title: `보스전 · ${bossName(boss)}`,
        detail: nextBoss ? '배운 패턴 7개를 한 대화에서 써보세요' : 'Week 1을 모두 끝냈어요. 한 번 더 도전해 보세요',
        action: nextBoss ? '바로 시작하기' : '다시 도전하기',
        run: () => onBoss(boss),
      };

  const openBoss = (r: Review) =>
    current
      ? snack({ text: '보스전은 Day 7까지 마친 뒤가 좋아요', action: { label: '그래도 하기', run: () => onBoss(r) } })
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
        <span className="block text-2xl font-extrabold leading-snug tracking-tight">{hero.title}</span>
        <span className="mt-1 block">{hero.detail}</span>
        <span className="mt-6 flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-banana-on text-lg font-bold text-white">
          <Play size={20} className="fill-current" aria-hidden /> {hero.action}
        </span>
      </button>

      <h2 className="mb-2 mt-8 text-lg font-extrabold">Week 1 경로</h2>
      <ol className="card py-1">
        {LESSONS.map((lesson, i) => {
          const done = state.completedDays.includes(lesson.day);
          const locked = !done && lesson !== current;
          return (
            <li key={lesson.day} className="relative">
              {i < LESSONS.length - 1 && (
                <span className={`absolute left-[1.0625rem] top-1/2 h-full w-0.5 ${done ? 'bg-mint' : 'bg-line'}`} aria-hidden />
              )}
              <button
                onClick={() => (locked ? snack({ text: `Day ${lesson.day - 1}까지 마치면 열려요` }) : onStart(lesson))}
                aria-disabled={locked}
                className="press flex min-h-16 w-full items-center gap-3 rounded-xl text-left"
              >
                <span
                  className={`relative grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-extrabold ${
                    done ? 'bg-mint text-banana-on' : lesson === current ? 'bg-ink text-surface' : 'border border-line bg-surface text-sub'
                  }`}
                  aria-hidden
                >
                  {done ? <Check size={18} strokeWidth={3} /> : lesson.day}
                </span>
                <span className="min-w-0 flex-1 py-2">
                  <span className={`block font-bold ${locked ? 'text-sub' : ''}`}>{lesson.target_pattern}</span>
                  <span className="block text-sm text-sub">{lesson.title}</span>
                </span>
                {locked ? <Lock size={16} className="text-sub" aria-label="잠김" /> : <span className="text-sm font-bold">{done ? '복습' : '오늘'}</span>}
              </button>
            </li>
          );
        })}
      </ol>

      <h2 className="mb-2 mt-8 flex items-center gap-2 text-lg font-extrabold"><Crown size={20} aria-hidden /> Week 1 보스전</h2>
      <ul className="space-y-3">
        {REVIEWS.map((r) => (
          <li key={r.id}>
            <button onClick={() => openBoss(r)} className="card press flex w-full items-center gap-3 text-left">
              <span className="flex-1">
                <span className="block font-bold">{bossName(r)}</span>
                <span className="block text-sm text-sub">
                  {r.difficulty === 'challenge' ? '도전' : '보통'}, 패턴 {r.target_patterns.length}개 중 {r.min_pass_count}개 쓰면 통과
                </span>
              </span>
              {state.passedReviews.includes(r.id) ? (
                <Check size={20} strokeWidth={3} className="text-leaf" aria-label="통과" />
              ) : current ? (
                <Lock size={16} className="text-sub" aria-label="Day 7 뒤 추천" />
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
