import { CircleCheck, Mic, Pencil, Volume2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { closest, diffWords } from '../lib/diff';
import { sameSentence, usesPattern } from '../lib/patterns';
import { buzz } from '../lib/speech';
import { useStore } from '../store';
import type { DrillItem, DrillLevel, PlayableLesson } from '../types';
import SpeakInput, { type SpeakInputHandle } from './SpeakInput';
import { SpeedButtons } from './ui';
import { DrillDiff } from './WordDiff';

const LEVEL_BADGE: Record<DrillLevel, { label: string; style: string }> = {
  core: { label: 'Core · 뼈대', style: 'bg-slate-100 text-slate-700 border-slate-200' },
  expand: { label: 'Expand · 확장', style: 'bg-sky-100 text-sky-800 border-sky-200' },
  natural: { label: 'Natural · 원어민 압축', style: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
};

/** 정답의 앞 2~3단어. 짧은 문장은 2단어만 보여 줍니다. */
function firstChunk(sentence: string) {
  const words = sentence.split(' ');
  return `${words.slice(0, words.length > 5 ? 3 : 2).join(' ')} …`;
}

function Answer({ drill }: { drill: DrillItem }) {
  return (
    <div className="mt-3 rounded-xl border border-line bg-leaf-soft p-4">
      <p lang="en" className="text-lg font-bold">{drill.target_en}</p>
      <div className="mt-2 flex flex-wrap gap-2"><SpeedButtons text={drill.target_en} /></div>
      <p className="mt-3 text-sm text-leaf">원어민 압축</p>
      <p lang="en" className="font-bold">{drill.native_alt}</p>
      <div className="mt-2 flex flex-wrap gap-2"><SpeedButtons text={drill.native_alt} /></div>
      <p className="mt-3 flex gap-2 leading-relaxed">
        <Volume2 size={18} className="mt-1 shrink-0" aria-hidden /> {drill.speaking_tip}
      </p>
    </div>
  );
}

export default function DrillStep({ lesson, index, onNext }: { lesson: PlayableLesson; index: number; onNext: () => void }) {
  const { addSentence } = useStore();
  const drill = lesson.drills[index];
  const badge = LEVEL_BADGE[drill.level];
  const [text, setText] = useState('');
  const [result, setResult] = useState<'idle' | 'miss' | 'pass'>('idle');
  const [hint, setHint] = useState(0);
  const input = useRef<SpeakInputHandle>(null);
  /** 글자만 고쳐 다시 낸 문장은 오늘 말한 수에 또 더하지 않습니다. */
  const counted = useRef(false);

  const check = (sentence: string) => {
    setText(sentence);
    // native_alt는 패턴 없이 말하는 표현도 있어 그대로 말하면 정답으로 인정합니다.
    if (usesPattern(sentence, lesson.match) || sameSentence(sentence, drill.native_alt)) {
      setResult('pass');
      if (!counted.current) addSentence();
      counted.current = true;
      buzz();
    } else setResult('miss');
  };
  const retry = () => { counted.current = false; input.current?.retry(); };
  const target = closest(text, [drill.target_en, drill.native_alt]);
  const perfect = diffWords(text, target).score === 1;

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
        <div className="card">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${badge.style}`}>{badge.label}</span>
            <span className="rounded-full bg-banana-soft px-2.5 py-0.5 text-xs font-bold text-banana-deep">{drill.feeling_cue}</span>
            <span className="ml-auto text-sm font-bold tabular-nums text-sub">{index + 1} / {lesson.drills.length}</span>
          </div>
          <h1 className="mt-3 text-2xl font-extrabold leading-snug tracking-tight">{drill.ko_prompt}</h1>
          <p className="mt-1.5 text-sub">느낌 힌트: {drill.hint}</p>
          <p className="mt-1 text-sm font-bold">{lesson.target_pattern}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {(['첫 덩어리 보기', '정답 & 소리 팁 보기'] as const).map((label, i) => (
              <button
                key={label}
                onClick={() => setHint(hint === i + 1 ? 0 : i + 1)}
                aria-pressed={hint === i + 1}
                className={`btn flex-1 border px-3 text-sm ${hint === i + 1 ? 'border-ink bg-ground' : 'border-edge bg-surface'}`}
              >
                {label}
              </button>
            ))}
          </div>
          {hint === 1 && <p lang="en" className="mt-3 rounded-xl bg-ground px-4 py-3 text-lg font-bold">{firstChunk(drill.target_en)}</p>}
          {hint === 2 && <Answer drill={drill} />}
        </div>

        <div aria-live="polite" className="mt-4 empty:hidden">
          {result !== 'idle' && (
            <div className="card">
              {result === 'pass' ? (
                <p className="mb-2 flex items-center gap-2 font-bold text-leaf">
                  <CircleCheck size={20} aria-hidden />
                  {perfect ? '완벽해요!' : usesPattern(text, lesson.match) ? '패턴 성공!' : '원어민처럼 말했어요!'}
                </p>
              ) : (
                <p className="mb-2 leading-relaxed"><b>{lesson.target_pattern}</b> 패턴이 아직 안 들렸어요.</p>
              )}
              <DrillDiff said={text} target={target} />
            </div>
          )}
        </div>
      </div>

      {result !== 'idle' && (
        <div className="pb-safe border-t border-line bg-surface px-5 pt-3">
          <div className="flex flex-wrap gap-2">
            <button className="btn-line flex-1 px-2" onClick={() => input.current?.edit()}><Pencil size={18} aria-hidden /> 글자 고치기</button>
            <button className={`${result === 'miss' ? 'btn-main' : 'btn-line'} flex-1 px-2`} onClick={retry}><Mic size={18} aria-hidden /> 다시 말하기</button>
          </div>
          {/* 음성 인식이 계속 틀려도 막히지 않도록 못 맞힌 문장도 넘어갈 수 있습니다. */}
          <button autoFocus={result === 'pass'} className={`${result === 'pass' ? 'btn-main' : 'btn text-sub'} mt-2 w-full`} onClick={onNext}>
            {result === 'miss' && '넘어가기: '}{index + 1 < lesson.drills.length ? '다음 문장' : '롤플레잉 시작'}
          </button>
          <div className="h-3" />
        </div>
      )}
      <SpeakInput
        ref={input}
        hidden={result !== 'idle'}
        value={text}
        onChange={(t) => { setText(t); setResult('idle'); }}
        onSubmit={check}
        submitOnSpeechEnd
      />
    </>
  );
}
