import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { backUp } from './lib/backup';
import { useCloudSync } from './lib/cloud';
import { reviewCard } from './lib/srs';
import { addWeak, countSentence, countWarmup, easeWeak, finishLesson, initialState, loadState, saveState } from './lib/storage';
import type { AppState, Lesson, NoteCard, Resume, TutorResponse, WeakKey } from './types';

function useStoreValue() {
  const [state, setState] = useState<AppState>(loadState);
  useEffect(() => { saveState(state); backUp(state); }, [state]);
  useCloudSync(state, setState);

  const setSettings = useCallback(
    (patch: Partial<AppState['settings']>) => setState((s) => ({ ...s, settings: { ...s.settings, ...patch } })),
    [],
  );
  const addSentence = useCallback(() => setState((s) => countSentence(s)), []);
  const addCard = useCallback((source: string, target_pattern: string, r: TutorResponse, situation_ko?: string) => {
    const now = Date.now();
    const card: NoteCard = {
      ...r,
      id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
      source,
      target_pattern,
      situation_ko,
      createdAt: now,
      reviewStage: 0,
      nextReviewAt: now,
    };
    setState((s) => ({ ...s, cards: [card, ...s.cards] }));
  }, []);
  const removeCard = useCallback(
    (id: string) => setState((s) => ({ ...s, cards: s.cards.filter((c) => c.id !== id) })),
    [],
  );
  /** 삭제 취소: 원래 순서로 되돌립니다. */
  const restoreCard = useCallback(
    (card: NoteCard) =>
      setState((s) => ({ ...s, cards: [...s.cards, card].sort((a, b) => b.createdAt - a.createdAt) })),
    [],
  );
  const gradeCard = useCallback(
    (id: string, remembered: boolean) =>
      setState((s) => ({ ...s, cards: s.cards.map((c) => (c.id === id ? reviewCard(c, remembered) : c)) })),
    [],
  );
  const setResume = useCallback((resume: Resume) => setState((s) => (s.completedDays.includes(resume.day) ? s : { ...s, resume })), []);
  const completeLesson = useCallback((lesson: Lesson) => setState((s) => finishLesson(s, lesson)), []);
  const warmed = useCallback((id: string) => setState((s) => countWarmup(s, id)), []);
  const noteWeak = useCallback((keys: WeakKey[]) => setState((s) => addWeak(s, keys)), []);
  const finishArena = useCallback(
    (id: string, percent: number, cleared: WeakKey[]) =>
      setState((s) => cleared.reduce(easeWeak, { ...s, arena: { ...s.arena, [id]: Math.max(s.arena[id] ?? 0, percent) } })),
    [],
  );
  const passReview = useCallback(
    (id: string) =>
      setState((s) => (s.passedReviews.includes(id) ? s : { ...s, passedReviews: [...s.passedReviews, id] })),
    [],
  );
  const resetProgress = useCallback(() => setState((s) => ({ ...initialState, settings: s.settings })), []);

  /** 가져온 기록으로 바꾸기 */
  const setAll = useCallback((next: AppState) => setState(next), []);

  return { state, setAll, setSettings, addSentence, addCard, removeCard, restoreCard, gradeCard, setResume, completeLesson, warmed, noteWeak, finishArena, passReview, resetProgress };
}

const StoreContext = createContext<ReturnType<typeof useStoreValue> | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  return <StoreContext.Provider value={useStoreValue()}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore must be used inside StoreProvider');
  return store;
}
