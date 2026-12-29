import { CheckCircle2, ChevronDown, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { getFeelingByKey, PHASE_META } from '../data/feelingMap';
import type { PhaseId, Lesson } from '../types';

interface Props {
  lessons: Lesson[];
  completedDays: number[];
  /** 처음에 펼쳐 둘 단계 */
  current: PhaseId;
  onSelectLesson: (lesson: Lesson) => void;
}

const PHASE_ORDER: PhaseId[] = ['phase1', 'phase2', 'phase3'];

/** 단계별 레슨 목록. 순서대로 권하지만 어느 날이든 바로 열 수 있습니다. */
export default function PhaseSectionList({ lessons, completedDays, current, onSelectLesson }: Props) {
  const [open, setOpen] = useState<PhaseId[]>([current]);
  return (
    <div className="space-y-4">
      {PHASE_ORDER.map((phaseId) => {
        const meta = PHASE_META[phaseId];
        const items = lessons.filter((l) => l.phaseId === phaseId);
        if (items.length === 0) return null;
        const done = items.filter((l) => completedDays.includes(l.day)).length;
        return (
          <section key={phaseId}>
            <h2>
            <button aria-expanded={open.includes(phaseId)} onClick={() => setOpen(open.includes(phaseId) ? open.filter((p) => p !== phaseId) : [...open, phaseId])} className="press flex w-full items-center gap-2 py-2 text-left">
              <span className="min-w-0 flex-1">
                <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-bold ${meta.badgeColor}`}>{meta.rankBadge}</span>
                <span className="mt-1.5 block text-lg font-extrabold">{meta.title}</span>
                <span className="block text-sm text-sub">{meta.subtitle}</span>
              </span>
              <span className="font-bold tabular-nums text-sub" role="img" aria-label={`${items.length}개 중 ${done}개 완료`}>
                {done}/{items.length}
              </span>
              <ChevronDown size={22} className={`shrink-0 ${open.includes(phaseId) ? 'rotate-180' : ''}`} aria-hidden />
            </button>
            </h2>
            {open.includes(phaseId) && <ul className="mt-2 space-y-2">
              {items.map((lesson) => (
                <li key={lesson.day}>
                  <button onClick={() => onSelectLesson(lesson)} className="card press flex min-h-16 w-full items-center gap-2 py-3 text-left">
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-extrabold text-banana-deep">DAY {lesson.day}</span>
                        <span className="rounded-md bg-ground px-2 py-0.5 text-xs font-semibold">{getFeelingByKey(lesson.feelingKey)?.cueBadge}</span>
                      </span>
                      <span className="mt-1 block font-bold">{lesson.target_pattern}</span>
                      <span className="block text-sm text-sub">{lesson.title}</span>
                    </span>
                    {completedDays.includes(lesson.day) ? (
                      <CheckCircle2 size={22} className="shrink-0 text-leaf" aria-label="완료" />
                    ) : (
                      <ChevronRight size={22} className="shrink-0 text-sub" aria-hidden />
                    )}
                  </button>
                </li>
              ))}
            </ul>}
          </section>
        );
      })}
    </div>
  );
}
