import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useCloudSync } from './lib/cloud';
import { countSentence, initialState, loadState, saveState } from './lib/storage';
import type { AppState, NoteCard, TutorResponse } from './types';

function useStoreValue() {
  const [state, setState] = useState<AppState>(loadState);
  useEffect(() => saveState(state), [state]);
  useCloudSync(state, setState);

  const setSettings = useCallback(
    (patch: Partial<AppState['settings']>) => setState((s) => ({ ...s, settings: { ...s.settings, ...patch } })),
    [],
  );
  const addSentence = useCallback(() => setState((s) => countSentence(s)), []);
  const addCard = useCallback((source: string, target_pattern: string, r: TutorResponse) => {
    const card = {
      ...r,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      source,
      target_pattern,
      createdAt: Date.now(),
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
  const completeDay = useCallback(
    (day: number) =>
      setState((s) => (s.completedDays.includes(day) ? s : { ...s, completedDays: [...s.completedDays, day] })),
    [],
  );
  const passReview = useCallback(
    (id: string) =>
      setState((s) => (s.passedReviews.includes(id) ? s : { ...s, passedReviews: [...s.passedReviews, id] })),
    [],
  );
  const setVideo = useCallback(
    (day: number, url: string) => setState((s) => ({ ...s, videos: { ...s.videos, [day]: url } })),
    [],
  );
  const resetProgress = useCallback(() => setState((s) => ({ ...initialState, settings: s.settings })), []);

  return { state, setSettings, addSentence, addCard, removeCard, restoreCard, completeDay, passReview, setVideo, resetProgress };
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
