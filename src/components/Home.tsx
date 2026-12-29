import logo from '../assets/logo.svg?inline';
import { Check, Crown, Flame, Lock, MessageCircle, Play, Settings, TrainFront } from 'lucide-react';
import { LESSONS } from '../data/lessons';
import { REVIEWS } from '../data/reviews';
import { currentStreak, todayCount } from '../lib/storage';
import { useStore } from '../store';
import type { Lesson, Review } from '../types';
import { useFeedback } from './Feedback';
import { SwitchRow } from './ui';

export default function Home({ onStart, onBoss, onSettings }: { onStart: (l: Lesson) => void; onBoss: (r: Review) => void; onSettings: () => void }) {
  const { state, setSettings } = useStore();
  const { snack } = useFeedback();
  const current = LESSONS.find((l) => !state.completedDays.includes(l.day));
  const nextBoss = REVIEWS.find((r) => !state.passedReviews.includes(r.id));
  const streak = currentStreak(state);
  const spoken = todayCount(state);

  return (
    <div className="px-5 pb-8">
      <header className="flex min-h-16 flex-wrap items-center gap-2">
        <img src={logo} alt="" className="h-8 w-8 rounded-lg" />
        <h1 className="mr-auto text-lg font-extrabold tracking-tight">BananaSpeak</h1>
        <span className="flex items-center gap-1 font-bold tabular-nums" role="img" aria-label={`연속 학습 ${streak}일`}>
          <Flame size={20} className={streak ? 'fill-banana text-banana-deep' : 'text-sub'} aria-hidden />
          {streak}
        </span>
        <span className="ml-2 flex items-center gap-1 font-bold tabular-nums" role="img" aria-label={`오늘 말한 문장 ${spoken}개`}>
          <MessageCircle size={19} className={spoken ? 'text-leaf' : 'text-sub'} aria-hidden />
          {spoken}
        </span>
        <button className="icon-btn -mr-2" onClick={onSettings} aria-label="설정 열기">
          <Settings size={22} aria-hidden />
        </button>
      </header>

      <SwitchRow
        label="조용한 모드"
        description={state.settings.quiet ? '타이핑으로 연습해요' : '지하철에선 켜고 타이핑하세요'}
        icon={<TrainFront size={22} className="shrink-0" aria-hidden />}
        checked={state.settings.quiet}
        onChange={(quiet) => setSettings({ quiet })}
        className="rounded-2xl bg-ground px-4"
      />

      <h2 className="mb-4 mt-7 text-2xl font-extrabold tracking-tight">
        {current ? `Day ${current.day}, 말해볼 차례예요` : nextBoss ? '이제 보스전이에요' : 'Week 1을 모두 끝냈어요'}
      </h2>

      <ol>
        {LESSONS.map((lesson, i) => {
          const done = state.completedDays.includes(lesson.day);
          const isCurrent = lesson === current;
          const locked = !done && !isCurrent;
          return (
            <li key={lesson.day} className="relative flex flex-wrap gap-x-4 pb-3">
              {lesson.phase !== LESSONS[i - 1]?.phase && (
                <h3 className="relative w-full bg-surface pb-1 pt-2 text-sm font-bold text-sub">{lesson.phase}</h3>
              )}
              {i < LESSONS.length - 1 && (
                <span className={`absolute bottom-0 left-[1.0625rem] top-12 w-0.5 ${done ? 'bg-banana' : 'bg-line'}`} aria-hidden />
              )}
              <span
                className={`relative mt-3 grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-extrabold ${
                  done ? 'bg-banana text-banana-on' : isCurrent ? 'bg-ink text-surface' : 'border border-line bg-surface text-sub'
                }`}
                aria-hidden
              >
                {done ? <Check size={18} strokeWidth={3} /> : lesson.day}
              </span>
              {isCurrent ? (
                <button onClick={() => onStart(lesson)} className="min-w-0 flex-1 basis-0 press rounded-3xl bg-banana p-5 text-left text-banana-on">
                  <span className="text-sm font-bold">Day {lesson.day}</span>
                  <span className="mt-1 block text-xl font-extrabold">{lesson.target_pattern}</span>
                  <span className="mt-1 block">{lesson.title}</span>
                  <span className="mt-4 flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-banana-on font-bold text-white">
                    <Play size={18} className="fill-current" aria-hidden /> 시작하기
                  </span>
                </button>
              ) : (
                <button
                  onClick={() => (locked ? snack({ text: `Day ${lesson.day - 1}까지 마치면 열려요` }) : onStart(lesson))}
                  aria-disabled={locked}
                  className="flex min-h-[3.75rem] min-w-0 flex-1 basis-0 items-center gap-3 rounded-2xl px-3 text-left active:bg-ground"
                >
                  <span className="flex-1">
                    <span className={`block font-bold ${locked ? 'text-sub' : ''}`}>{lesson.target_pattern}</span>
                    <span className="block text-sm text-sub">{lesson.title}</span>
                  </span>
                  {locked ? <Lock size={16} className="text-sub" aria-label="잠김" /> : <span className="text-sm font-bold">복습</span>}
                </button>
              )}
            </li>
          );
        })}
      </ol>

      <section className="mt-5">
        <h3 className="flex items-center gap-2 text-lg font-extrabold">
          <Crown size={20} aria-hidden /> Week 1 보스전
        </h3>
        <p className="mb-3 mt-1 text-sub">
          {current ? 'Day 7까지 마치면 열려요. 배운 패턴을 한 대화에서 모두 써봐요.' : '배운 패턴을 한 대화에서 모두 써보세요.'}
        </p>
        <ul className="space-y-3">
          {REVIEWS.map((r) => {
            const passed = state.passedReviews.includes(r.id);
            const highlight = !current && r === nextBoss;
            return (
              <li key={r.id}>
                <button
                  onClick={() => (current ? snack({ text: 'Day 7까지 마치면 열려요' }) : onBoss(r))}
                  aria-disabled={Boolean(current)}
                  className={`flex w-full items-center gap-3 rounded-2xl p-4 text-left press ${
                    highlight ? 'bg-banana text-banana-on' : 'border border-edge bg-surface'
                  }`}
                >
                  <span className="flex-1">
                    <span className={`block font-bold ${current ? 'text-sub' : ''}`}>{r.title.replace(/^.*?보스전:\s*/, '')}</span>
                    <span className={`block text-sm ${highlight ? '' : 'text-sub'}`}>
                      {r.difficulty === 'challenge' ? '도전' : '보통'}, 패턴 {r.target_patterns.length}개 중 {r.min_pass_count}개 쓰면 통과
                    </span>
                  </span>
                  {current ? (
                    <Lock size={16} className="text-sub" aria-label="잠김" />
                  ) : passed ? (
                    <Check size={20} strokeWidth={3} className="text-leaf" aria-label="통과" />
                  ) : (
                    <Play size={18} className="fill-current" aria-hidden />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
