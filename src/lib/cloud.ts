import { useEffect, useRef, useState } from 'react';
import type { AppState } from '../types';
import { IN_CLAUDE, loadCapability } from './claude';
import { mergeStates, withDefaults } from './storage';

const DIRTY = 'bananaspeak:unsynced';
const MAX_CARDS = 500; // 문서 하나에 담을 수 있는 크기를 넘지 않도록
type Save = (state: AppState) => Promise<void>;

const flag = {
  get: () => { try { return localStorage.getItem(DIRTY) === '1'; } catch { return false; } },
  set: (on: boolean) => { try { if (on) localStorage.setItem(DIRTY, '1'); else localStorage.removeItem(DIRTY); } catch { /* 저장 공간 없음 */ } },
};

/** Claude 버전에서만: 학습 기록을 본인만 볼 수 있는 자리에 저장해 여러 기기에서 이어갑니다. */
export function useCloudSync(state: AppState, setState: (update: (s: AppState) => AppState) => void) {
  const [save, setSave] = useState<Save | null>(null);
  const synced = useRef<AppState>(state);

  useEffect(() => {
    if (!IN_CLAUDE) return;
    let alive = true;
    void (async () => {
      const [db, user] = await Promise.all([loadCapability('db'), loadCapability('user')]);
      if (!db || !user) return;
      const doc = db.doc(`data/users/${await user.id()}/progress`);
      const snap = await doc.get();
      // 캐시만 읽힌 경우에는 실제 기록을 모르므로 덮어쓰지 않습니다.
      if (!alive || snap.metadata.fromCache) return;
      if (snap.exists) {
        const remote = withDefaults(structuredClone(snap.data()) as Partial<AppState>);
        const changed = flag.get();
        setState((mine) => {
          const next = changed || mine !== synced.current ? mergeStates(mine, remote) : remote;
          if (next === remote) synced.current = remote;
          return next;
        });
      }
      setSave(() => (s: AppState) => 
        // 값이 없는 칸(undefined)은 저장소가 받지 않으므로 JSON으로 걸러 냅니다.
        doc.set(JSON.parse(JSON.stringify({ ...s, cards: s.cards.slice(0, MAX_CARDS), settings: { ...s.settings, apiKey: '' } }))));
    })().catch(() => {}); // 실패해도 이 브라우저에는 그대로 저장됩니다.
    return () => { alive = false; };
  }, [setState]);

  const latest = useRef(state);
  latest.current = state;
  const writing = useRef<Promise<void>>(Promise.resolve());
  useEffect(() => {
    if (!IN_CLAUDE || state === synced.current) return;
    flag.set(true);
    if (!save) return;
    const timer = setTimeout(() => {
      // 한 번에 하나씩 순서대로 저장합니다.
      writing.current = writing.current.then(() => save(state)).then(
        () => { synced.current = state; if (latest.current === state) flag.set(false); },
        () => {},
      );
    }, 800);
    return () => clearTimeout(timer);
  }, [state, save]);
}
