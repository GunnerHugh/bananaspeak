import { PATTERNS } from '../lib/patterns';
import type { FeelingKey, Lesson, Mission } from '../types';
import { CURRICULUM } from './curriculum';
import { FEELING_MAP } from './feelingMap';

export const LESSONS: Lesson[] = CURRICULUM;
/** 권하는 순서: 단계별로, 그 안에서는 day 순. (Day 25는 뼈대 보강이라 Phase 1의 마지막입니다) */
export const PATH: Lesson[] = [...LESSONS].sort((a, b) => a.phaseId.localeCompare(b.phaseId) || a.day - b.day);
export const lessonFor = (key: FeelingKey) => LESSONS.find((l) => l.feelingKey === key)!;

export function lessonMission(lesson: Lesson): Mission {
  const { scenario, starter_message, starter_message_ko, mission_goal, mock_replies } = lesson.roleplay;
  return {
    source: `Day ${lesson.day}`,
    scenario,
    opening: { en: starter_message, ko: starter_message_ko },
    patterns: [{ key: lesson.feelingKey, pattern: lesson.target_pattern, match: PATTERNS[lesson.feelingKey], sample: lesson.briefing.examples[0].en, tip: FEELING_MAP[lesson.feelingKey].soundRule }],
    distinct: false,
    passAt: mission_goal,
    finishAt: mission_goal,
    mockReply: (turn) => mock_replies[turn % mock_replies.length],
  };
}
