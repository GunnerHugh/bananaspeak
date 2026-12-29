import type { AppState } from '../types';

const KEY = 'bananaspeak:v1';

export const initialState: AppState = {
  completedDays: [],
  passedReviews: [],
  streak: { count: 0, lastDate: '' },
  today: { date: '', count: 0 },
  cards: [],
  videos: {},
  settings: { apiKey: '', quiet: false, slowVoice: false, autoVoice: true },
};

/** 기기 현지 시간 기준 날짜 (YYYY-MM-DD) */
export function dateKey(offsetDays = 0, now = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const withDefaults = (saved: Partial<AppState>): AppState => ({
  ...initialState, ...saved, settings: { ...initialState.settings, ...saved.settings },
});

export function loadState(): AppState {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<AppState>;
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
  const cards = new Map([...theirs.cards, ...mine.cards].map((c) => [c.id, c]));
  const later = <T extends { count: number }>(a: T, b: T, date: (v: T) => string) =>
    date(a) === date(b) ? (a.count >= b.count ? a : b) : date(a) > date(b) ? a : b;
  return {
    completedDays: [...new Set([...theirs.completedDays, ...mine.completedDays])],
    passedReviews: [...new Set([...theirs.passedReviews, ...mine.passedReviews])],
    streak: later(mine.streak, theirs.streak, (s) => s.lastDate),
    today: later(mine.today, theirs.today, (t) => t.date),
    cards: [...cards.values()].sort((a, b) => b.createdAt - a.createdAt),
    videos: { ...theirs.videos, ...mine.videos },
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
