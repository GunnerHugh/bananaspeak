import { ArrowRight, PlayCircle, Sparkles, Volume2 } from 'lucide-react';
import { getFeelingByKey } from '../data/feelingMap';
import { useStore } from '../store';
import type { PlayableLesson } from '../types';
import Scene from './Scene';
import { SpeedButtons } from './ui';

export default function BriefingStep({ lesson, onNext }: { lesson: PlayableLesson; onNext: () => void }) {
  const { state } = useStore();
  const { briefing } = lesson;
  const feeling = getFeelingByKey(lesson.feelingKey);
  const tag = getFeelingByKey('pp_tag');
  // 예전 버전에서 직접 저장한 링크도 계속 열 수 있습니다.
  const clip = state.videos[lesson.day] || briefing.youtube_clip_url;
  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
        <div className="card p-5">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-banana-soft px-3 py-1 text-sm font-bold text-banana-deep">
            <Sparkles size={15} aria-hidden /> 30초 감각 스냅샷 · {feeling.cueBadge}
          </p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight">{lesson.target_pattern}</h1>
          <p className="mt-2 text-lg font-bold leading-snug">{briefing.core_feeling}</p>

          <div className="theme-light mt-4 rounded-2xl bg-banana-soft p-4 text-ink">
            <Scene day={lesson.day} label={briefing.metaphor} />
            <p className="mt-3 leading-relaxed"><b className="text-banana-deep">이미지 비유</b> {briefing.metaphor}</p>
          </div>
          {lesson.target_pattern.includes('PP') && (
            <p className="mt-3 leading-relaxed"><b>{tag.pattern}</b> {tag.coreFeeling}</p>
          )}

          <p className="mt-4 flex gap-2 leading-relaxed text-sub">
            <Volume2 size={18} className="mt-1 shrink-0" aria-hidden />
            <span><b className="text-ink">소리 포인트</b> {feeling.soundRule}</span>
          </p>

          <ul className="mt-4 space-y-3">
            {briefing.examples.slice(0, 2).map((ex) => (
              <li key={ex.en} className="rounded-xl border border-line bg-page p-3">
                <p lang="en" className="text-lg font-bold">{ex.en}</p>
                <p className="text-sub">{ex.ko}</p>
                <p className="mt-1 text-[0.9375rem] text-banana-deep">{ex.tip}</p>
                <div className="mt-2 flex flex-wrap gap-2"><SpeedButtons text={ex.en} /></div>
              </li>
            ))}
          </ul>

          {clip && (
            <a href={clip} target="_blank" rel="noopener noreferrer" className="btn-line mt-4 w-full">
              <PlayCircle size={18} aria-hidden /> 원본 강의 클립 보기
            </a>
          )}
        </div>
      </div>
      <div className="pb-safe border-t border-line bg-surface px-5 pt-3">
        <button className="btn-main mb-3 w-full" onClick={onNext}>
          감각 잡혔어, 바로 입으로 말해보기 <ArrowRight size={18} className="shrink-0" aria-hidden />
        </button>
      </div>
    </>
  );
}
