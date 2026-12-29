import type { NoteCard } from '../types';

/** 복습 단계(0→1→2→3)마다 다음 복습까지 기다리는 날 수 */
export const INTERVAL_DAYS = [0, 1, 3, 7] as const;
export const LAST_STAGE = INTERVAL_DAYS.length - 1;

/** 밤에 복습해도 다음 날 아침부터 다시 볼 수 있도록, 시각이 아니라 날짜로 셉니다. */
const startOfDay = (now: number, offset = 0) => {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset).getTime();
};

/** 기억나면 한 단계 위로, 헷갈리면 처음으로. 마지막 단계는 7일마다 다시 나옵니다. */
export function reviewCard(card: NoteCard, remembered: boolean, now = Date.now()): NoteCard {
  const reviewStage = remembered ? Math.min(card.reviewStage + 1, LAST_STAGE) : 0;
  const nextReviewAt = remembered ? startOfDay(now, INTERVAL_DAYS[reviewStage]) : now;
  return { ...card, reviewStage, nextReviewAt, reviewedAt: now };
}

export const dueCards = (cards: NoteCard[], now = Date.now()) =>
  cards.filter((c) => c.nextReviewAt <= now).sort((a, b) => a.nextReviewAt - b.nextReviewAt);

export function dueLabel(card: NoteCard, now = Date.now()): string {
  if (card.nextReviewAt <= now) return '오늘 복습';
  const days = Math.round((startOfDay(card.nextReviewAt) - startOfDay(now)) / 86_400_000);
  return days <= 1 ? '내일 복습' : `${days}일 뒤 복습`;
}
