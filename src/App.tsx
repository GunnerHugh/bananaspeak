import { BookOpen, House, Settings } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';
import BossPlayer from './components/BossPlayer';
import { FeedbackProvider, useFeedback } from './components/Feedback';
import Home from './components/Home';
import LessonPlayer from './components/LessonPlayer';
import Notebook from './components/Notebook';
import ReviewSession from './components/ReviewSession';
import SettingsModal from './components/SettingsModal';
import SettingsPanel from './components/SettingsPanel';
import Training from './components/Training';
import { useWarmMic } from './components/useWarmMic';
import { LESSONS } from './data/lessons';
import { IN_CLAUDE } from './lib/claude';
import { dueCards } from './lib/srs';
import { StoreProvider, useStore } from './store';
import type { Lesson, Review } from './types';

const TABS = [
  { id: 'home', label: '홈', icon: House },
  { id: 'notes', label: '오답노트', icon: BookOpen },
  { id: 'settings', label: '설정', icon: Settings },
] as const;
type Tab = (typeof TABS)[number]['id'];

function Shell() {
  const { state } = useStore();
  const { snack } = useFeedback();
  const warm = useWarmMic();
  const [tab, setTab] = useState<Tab>('home');
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [review, setReview] = useState<Review | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [train, setTrain] = useState<string | null>(null);
  const due = dueCards(state.cards).length;
  const [settingsOpen, setSettingsOpen] = useState(false);
  const main = useRef<HTMLElement>(null);
  const scroll = useRef<Record<Tab, number>>({ home: 0, notes: 0, settings: 0 });

  // 기본은 밝은 화면. claude.ai 안에서는 그쪽 테마를 따릅니다.
  const { dark } = state.settings;
  useLayoutEffect(() => {
    if (IN_CLAUDE) return;
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0f172a' : '#f8fafc');
  }, [dark]);

  // 탭을 오가도 보던 위치를 유지합니다.
  useLayoutEffect(() => {
    main.current?.scrollTo(0, scroll.current[tab]);
  }, [tab]);

  const select = (next: Tab) => {
    if (next === tab) main.current?.scrollTo({ top: 0, behavior: 'smooth' });
    setTab(next);
  };
  const start = (open: () => void) => {
    snack(null);
    scroll.current.home = 0;
    open();
  };

  return (
    <div className="px-safe fixed inset-x-0 top-[var(--app-top,0px)] mx-auto flex h-[var(--app-h,100dvh)] max-w-md flex-col overflow-hidden bg-page sm:shadow-xl">
      {lesson ? (
        <LessonPlayer key={lesson.day} lesson={lesson} onClose={() => setLesson(null)} />
      ) : review ? (
        <BossPlayer key={review.id} review={review} onClose={() => setReview(null)} />
      ) : reviewing ? (
        <ReviewSession onClose={() => setReviewing(false)} />
      ) : train ? (
        <Training key={train} id={train} onClose={() => setTrain(null)} onLesson={(day) => { setTrain(null); setLesson(LESSONS.find((l) => l.day === day) ?? null); }} />
      ) : (
        <>
          <main
            ref={main}
            onScroll={(e) => { scroll.current[tab] = e.currentTarget.scrollTop; }}
            className="pt-safe min-h-0 flex-1 overflow-y-auto"
          >
            {tab === 'home' && (
              <Home
                onStart={(l) => start(() => { if (state.resume?.day === l.day) warm(); setLesson(l); })}
                onBoss={(r) => start(() => { warm(); setReview(r); })}
                onTrain={(id) => start(() => { if (id === 'warmup') warm(); setTrain(id); })}
                onSettings={() => setSettingsOpen(true)}
              />
            )}
            {tab === 'notes' && <Notebook onGoHome={() => setTab('home')} onReview={() => { snack(null); warm(); setReviewing(true); }} />}
            {tab === 'settings' && (
              <div className="px-5">
                <h1 className="flex min-h-16 items-center text-xl font-extrabold">설정</h1>
                <SettingsPanel />
              </div>
            )}
          </main>
          <nav aria-label="주요 화면" className="pb-safe grid shrink-0 grid-cols-3 border-t border-line bg-surface">
            {TABS.map(({ id, label, icon: Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  onClick={() => select(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-16 flex-col items-center justify-center gap-1 py-1.5 text-xs font-semibold ${active ? 'text-ink' : 'text-sub'}`}
                >
                  <span className={`relative grid h-8 w-14 place-items-center rounded-full transition ${active ? 'bg-banana text-banana-on' : ''}`}>
                    <Icon size={22} strokeWidth={active ? 2.6 : 2} aria-hidden />
                    {id === 'notes' && due > 0 && (
                      <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-coral px-1 text-xs font-bold text-surface" aria-label={`오늘 복습 ${due}개`}>{due > 99 ? '99+' : due}</span>
                    )}
                  </span>
                  {label}
                </button>
              );
            })}
          </nav>
        </>
      )}
      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <FeedbackProvider>
        <Shell />
      </FeedbackProvider>
    </StoreProvider>
  );
}
