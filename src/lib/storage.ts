import type { AppState, NoteCard } from '../types';

const KEY = 'bananaspeak:v1';

export const initialState: AppState = {
  completedDays: [],
  passedReviews: [],
  streak: { count: 0, lastDate: '' },
  today: { date: '', count: 0 },
  cards: [],
  videos: {},
  resume: null,
  settings: { apiKey: '', quiet: false, slowVoice: false, autoVoice: true, handsFree: true, dailyGoal: 20, dark: false },
};

/** 기기 현지 시간 기준 날짜 (YYYY-MM-DD) */
export function dateKey(offsetDays = 0, now = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const list = <T>(value: T[] | undefined): T[] => (Array.isArray(value) ? value : []);

/** 복습 정보가 없던 예전 카드는 지금 바로 복습할 카드가 됩니다. */
function upgradeCard(card: NoteCard): NoteCard {
  const createdAt = Number(card.createdAt) || 0;
  return {
    ...card,
    createdAt,
    matched_patterns: list(card.matched_patterns),
    reviewStage: Math.min(3, Math.max(0, Math.trunc(Number(card.reviewStage)) || 0)),
    nextReviewAt: Number(card.nextReviewAt) || createdAt,
  };
}

/** 예전 버전이나 일부가 빠진 데이터를 지금 모양으로 맞춥니다. */
export function withDefaults(saved: Partial<AppState> | null): AppState {
  const s = saved ?? {};
  return {
    completedDays: list(s.completedDays),
    passedReviews: list(s.passedReviews),
    streak: { ...initialState.streak, ...s.streak },
    today: { ...initialState.today, ...s.today },
    cards: list(s.cards).filter((c) => c && c.id && c.user_original && c.native_upgrade).map(upgradeCard),
    videos: { ...s.videos },
    resume: s.resume ?? null,
    settings: { ...initialState.settings, ...s.settings },
  };
}

export function loadState(): AppState {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<AppState> | null;
    const state = withDefaults(saved);
    // 예전에 저장한 OpenAI 키는 더 쓰지 않으므로 지웁니다.
    return state.settings.apiKey.startsWith('sk-ant-') ? state : { ...state, settings: { ...state.settings, apiKey: '' } };
  } catch {
    return initialState;
  }
}

export function saveState(state: AppState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // 저장 공간이 막힌 환경(시크릿 모드 등)에서도 앱은 계속 동작합니다.
  }
}

/** 다른 기기의 기록과 아직 올리지 못한 이 기기의 기록을 합칩니다. */
export function mergeStates(mine: AppState, theirs: AppState): AppState {
  const cards = new Map(theirs.cards.map((c) => [c.id, c]));
  for (const c of mine.cards) {
    // 같은 카드는 더 최근에 복습한 쪽을 남깁니다.
    if ((cards.get(c.id)?.reviewedAt ?? -1) <= (c.reviewedAt ?? 0)) cards.set(c.id, c);
  }
  const later = <T extends { count: number }>(a: T, b: T, date: (v: T) => string) =>
    date(a) === date(b) ? (a.count >= b.count ? a : b) : date(a) > date(b) ? a : b;
  return {
    completedDays: [...new Set([...theirs.completedDays, ...mine.completedDays])],
    passedReviews: [...new Set([...theirs.passedReviews, ...mine.passedReviews])],
    streak: later(mine.streak, theirs.streak, (s) => s.lastDate),
    today: later(mine.today, theirs.today, (t) => t.date),
    cards: [...cards.values()].sort((a, b) => b.createdAt - a.createdAt),
    videos: { ...theirs.videos, ...mine.videos },
    resume: mine.resume ?? theirs.resume,
    settings: mine.settings,
  };
}

/** 문장 하나를 말할 때마다 호출: 오늘 문장 수와 불꽃을 함께 갱신 */
export function countSentence(state: AppState, now = new Date()): AppState {
  const today = dateKey(0, now);
  const { count, lastDate } = state.streak;
  const streak =
    lastDate === today ? state.streak : { count: lastDate === dateKey(-1, now) ? count + 1 : 1, lastDate: today };
  return {
    ...state,
    streak,
    today: { date: today, count: state.today.date === today ? state.today.count + 1 : 1 },
  };
}

export const currentStreak = (s: AppState, now = new Date()) =>
  s.streak.lastDate === dateKey(0, now) || s.streak.lastDate === dateKey(-1, now) ? s.streak.count : 0;

export const todayCount = (s: AppState) => (s.today.date === dateKey() ? s.today.count : 0);
