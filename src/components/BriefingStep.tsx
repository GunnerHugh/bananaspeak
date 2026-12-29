import { ArrowRight, Dumbbell, PlayCircle, Repeat, Sparkles, Volume2 } from 'lucide-react';
import { FEELING_MAP } from '../data/feelingMap';
import { LESSONS } from '../data/lessons';
import { warmupItems } from '../lib/storage';
import { useStore } from '../store';
import type { FeelingKey, Lesson } from '../types';
import Beats from './Beats';
import FeelingCard from './FeelingCards';
import Picture from './Picture';
import TalkPlayer from './TalkPlayer';
import { SpeedButtons, SwitchRow } from './ui';

/** 레슨과 짝이 되는 빠른 훈련 */
const PARTNER: Partial<Record<FeelingKey, { id: string; label: string }>> = {
  same_stuff: { id: 'nouns', label: '셀까 말까 1초 퀴즈' },
  put_take_get: { id: 'deck:ptg', label: '손으로 vs 애써서 48패턴' },
  have_get_take: { id: 'deck:hgt', label: '실전 12문제' },
  daily_moves: { id: 'deck:moves', label: '하루 동작 78개 퀵 루프' },
  two_second: { id: 'vary', label: '2초 변주 드릴' },
  front_fast: { id: 'drama', label: '미드 학습 로드맵' },
  how_ask: { id: 'deck:how', label: 'How 질문 50개 셔플' },
};

interface Props { lesson: Lesson; onNext: () => void; onTrain: (id: string) => void }

export default function BriefingStep({ lesson, onNext, onTrain }: Props) {
  const { state, setSettings } = useStore();
  const { briefing, feelingKey } = lesson;
  const feeling = FEELING_MAP[feelingKey];
  const partner = PARTNER[feelingKey];
  const clips = [briefing.youtube_clip_url, ...briefing.more_clips];
  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
        {warmupItems(state, LESSONS).length > 0 && (
          <button className="card press mb-3 flex w-full items-center gap-3 text-left" onClick={() => onTrain('warmup')}>
            <Repeat size={22} className="shrink-0" aria-hidden />
            <span className="min-w-0"><b className="block">워밍업: 최근 레슨 누적 복습</b><span className="block text-sm text-sub">최대 10개 레슨 표현 랜덤 5문장</span></span>
          </button>
        )}
        <TalkPlayer key={lesson.day} day={lesson.day} />
        <div className="card p-5">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-banana-soft px-3 py-1 text-sm font-bold text-banana-deep">
            <Sparkles size={15} className="shrink-0" aria-hidden /> 30초 감각 스냅샷 · {feeling.cueBadge}
          </p>
          <h1 className="mt-3 break-words text-2xl font-extrabold tracking-tight">{lesson.target_pattern}</h1>
          <p className="mt-2 text-lg font-bold leading-snug">{briefing.core_feeling}</p>

          <div className="mt-4 rounded-2xl bg-banana-soft p-3">
            <Picture sides={briefing.picture} />
            <p className="mt-3 leading-relaxed"><b className="text-banana-deep">이미지 비유</b> {briefing.metaphor}</p>
          </div>

          <p className="mt-4 flex gap-2 leading-relaxed text-sub">
            <Volume2 size={18} className="mt-1 shrink-0" aria-hidden />
            <span><b className="text-ink">소리 포인트</b> {feeling.soundRule}</span>
          </p>

          <SwitchRow label="전반부 가속화 표시" description="흘릴 앞부분은 작게, 힘줄 말은 진하게" checked={state.settings.accent} onChange={(accent) => setSettings({ accent })} className="mt-2" />
          <ul className="mt-2 space-y-3">
            {briefing.examples.map((ex) => (
              <li key={ex.en} className="rounded-xl border border-line bg-page p-3">
                <p className="text-lg font-bold"><Beats text={ex.en} /></p>
                <p className="text-sub">{ex.ko}</p>
                <p className="mt-1 text-[0.9375rem] text-banana-deep">{ex.tip}</p>
                <div className="mt-2 flex flex-wrap gap-2"><SpeedButtons text={ex.en} /></div>
              </li>
            ))}
          </ul>
          <div className="mt-3 empty:hidden"><FeelingCard of={feelingKey} /></div>

          {partner && (
            <button className="btn-line mt-4 w-full" onClick={() => onTrain(partner.id)}><Dumbbell size={18} className="shrink-0" aria-hidden /> {partner.label}</button>
          )}
          {clips.map((url, i) => (
            <a key={url} href={url} target="_blank" rel="noopener noreferrer" className="btn-line mt-2 w-full">
              <PlayCircle size={18} className="shrink-0" aria-hidden /> 원본 강의 보기{clips.length > 1 && ` ${i + 1}`}
            </a>
          ))}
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
