import type { FeelingKey, Lesson, WeakKey } from '../types';
import { DIAGNOSTICS } from './diagnostics';
import { FEELING_MAP } from './feelingMap';
import { lessonFor } from './lessons';

/** 꼬리 s 실수는 레슨 대신 3인칭 자가진단으로 보냅니다. */
export const weakKeyOf = (key: FeelingKey): WeakKey => (key === 'two_second' ? 'third' : key);

/** 약점의 이름과, 눌렀을 때 바로 열 훈련 */
export type Remedy = { label: string } & ({ lesson: Lesson } | { arena: string });

export function remedyFor(key: WeakKey): Remedy | null {
  if (key === 'third') return { label: '3인칭 s / does', arena: DIAGNOSTICS[2].id };
  if (key === 'past') return { label: '지난 일 모양', arena: DIAGNOSTICS[5].id };
  return FEELING_MAP[key] ? { label: FEELING_MAP[key].pattern, lesson: lessonFor(key) } : null;
}
