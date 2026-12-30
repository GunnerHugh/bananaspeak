import type { AppState } from '../types';
import { appBackup } from './native';
import { dateKey, mergeStates, withDefaults } from './storage';

/* 학습 기록을 파일로 묶고 풀기. API 키는 어떤 경우에도 넣지 않습니다. */

const APP = 'bananaspeak';
const MAX_LENGTH = 20_000_000;

export const fileName = (now = new Date()) => `bananaspeak-${dateKey(0, now)}.json`;

export function pack(state: AppState, now = new Date()): string {
  const { apiKey: _, ...settings } = state.settings;
  return JSON.stringify({ app: APP, version: 1, savedAt: now.toISOString(), state: { ...state, settings } });
}

/** 바나나스픽 기록이 아니면 null */
export function unpack(text: string): AppState | null {
  if (!text || text.length > MAX_LENGTH) return null;
  try {
    const file = JSON.parse(text) as { app?: unknown; state?: Partial<AppState> } | null;
    if (file?.app !== APP || !file.state || typeof file.state !== 'object') return null;
    const state = withDefaults(file.state);
    return {
      ...state,
      completedDays: state.completedDays.filter((d) => Number.isInteger(d)),
      cards: state.cards.filter((c) => typeof c.user_original === 'string' && typeof c.native_upgrade === 'string'),
      videos: Object.fromEntries(Object.entries(state.videos).filter(([, url]) => /^https?:\/\//.test(String(url)))),
      settings: { ...state.settings, apiKey: '' },
    };
  } catch {
    return null;
  }
}

export const hasProgress = (s: AppState) =>
  s.completedDays.length + s.cards.length + s.passedReviews.length + s.streak.count + Object.keys(s.arena).length > 0 || s.resume !== null;

/** 가져온 기록을 지금 기록과 합칩니다. 아직 아무것도 안 한 기기라면 설정도 가져옵니다. */
export function absorb(mine: AppState, theirs: AppState): AppState {
  const merged = mergeStates(mine, theirs);
  return {
    ...merged,
    resume: merged.resume && merged.completedDays.includes(merged.resume.day) ? null : merged.resume,
    settings: hasProgress(mine) ? mine.settings : { ...theirs.settings, apiKey: mine.settings.apiKey },
  };
}

let waiting: AppState | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
function flush() {
  clearTimeout(timer);
  if (waiting) appBackup?.save(pack(waiting)).catch(() => {});
  waiting = null;
}
/** 앱 백업. 빈 기록은 보내지 않아서, 초기화해도 지난 백업이 지워지지 않습니다. */
export function backUp(state: AppState) {
  if (!appBackup) return;
  clearTimeout(timer);
  if (!hasProgress(state)) return flush();
  waiting = state;
  timer = setTimeout(flush, 1000);
}
/** 초기화 직전 기록을 따로 남깁니다. 같은 날 다시 공부해도 덮이지 않습니다. */
export const backUpBeforeReset = async (state: AppState) => {
  if (appBackup && hasProgress(state)) await appBackup.save(pack(state), true);
};
if (appBackup) document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });

/** 파일로 내보내기. 사용자가 취소하면 false */
export async function exportFile(state: AppState, share: boolean): Promise<boolean> {
  const text = pack(state);
  const name = fileName();
  if (appBackup) return appBackup.share(text, name);
  const file = new File([text], name, { type: 'application/json' });
  // 홈 화면에 추가한 아이폰 웹앱은 내려받기가 안 될 때가 있어 공유 창을 씁니다.
  if (share && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return false;
    }
  }
  const url = URL.createObjectURL(file);
  const link = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}
