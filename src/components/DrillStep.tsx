import { CircleCheck, Mic, Pencil } from 'lucide-react';
import { useRef, useState } from 'react';
import { closest, diffWords } from '../lib/diff';
import { sameSentence, usesPattern } from '../lib/patterns';
import { buzz } from '../lib/speech';
import { useStore } from '../store';
import type { Drill, Lesson } from '../types';
import SpeakInput, { type SpeakInputHandle } from './SpeakInput';
import { SpeedButtons } from './ui';
import { DrillDiff } from './WordDiff';

const LEVEL = { core: '핵심', expand: '확장', natural: '실전' };
const HINTS = ['느낌 힌트', '첫 덩어리', '정답 듣기'] as const;

/** 정답의 앞 2~3단어. 짧은 문장은 2단어만 보여 줍니다. */
function firstChunk(sentence: string) {
  const words = sentence.split(' ');
  return `${words.slice(0, words.length > 5 ? 3 : 2).join(' ')} …`;
}

function Answer({ drill }: { drill: Drill }) {
  return (
    <div className="divide-y divide-line">
      {[{ label: '모범 문장', en: drill.target_en, tip: drill.speaking_tip }, { label: '원어민은 이렇게도', en: drill.native_alt, tip: '' }].map((a) => (
        <div key={a.label} className="py-3 first:pt-0 last:pb-0">
          <p className="text-sm text-sub">{a.label}</p>
          <p lang="en" className="mt-0.5 text-lg font-bold">{a.en}</p>
          {a.tip && <p className="mt-1 text-[0.9375rem] leading-relaxed">{a.tip}</p>}
          <div className="mt-2 flex flex-wrap gap-2"><SpeedButtons text={a.en} /></div>
        </div>
      ))}
    </div>
  );
}

export default function DrillStep({ lesson, index, onNext }: { lesson: Lesson; index: number; onNext: () => void }) {
  const { addSentence } = useStore();
  const drill = lesson.drills[index];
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
        <p className="font-bold text-sub">{index + 1} / {lesson.drills.length} {LEVEL[drill.level]}</p>
        <h1 className="mt-2 text-2xl font-extrabold leading-snug tracking-tight">{drill.ko}</h1>
        <p className="mt-3 inline-block rounded-xl bg-banana-soft px-3 py-1.5 font-bold">{lesson.target_pattern}</p>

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

        <div className="card mt-4">
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-ground p-1" role="group" aria-label="힌트 단계">
            {HINTS.map((label, i) => (
              <button
                key={label}
                onClick={() => setHint(i)}
                aria-pressed={hint === i}
                className={`press min-h-12 rounded-lg px-1 text-sm font-bold ${hint === i ? 'bg-surface shadow-sm' : 'text-sub'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="mt-3">
            {hint === 0 && <p>{drill.hint}</p>}
            {hint === 1 && <p lang="en" className="text-lg font-bold">{firstChunk(drill.target_en)}</p>}
            {hint === 2 && <Answer drill={drill} />}
          </div>
        </div>
      </div>

      {result !== 'idle' && (
        <div className="pb-safe border-t border-line bg-surface px-5 pt-3">
          <div className="flex flex-wrap gap-2">
            <button className="btn-line flex-1 px-2" onClick={() => input.current?.edit()}><Pencil size={18} aria-hidden /> 글자 고치기</button>
            <button className={`${result === 'miss' ? 'btn-main' : 'btn-line'} flex-1 px-2`} onClick={retry}><Mic size={18} aria-hidden /> 다시 말하기</button>
          </div>
          {result === 'pass' && (
            <button autoFocus className="btn-main mt-2 w-full" onClick={onNext}>
              {index + 1 < lesson.drills.length ? '다음 문장' : '롤플레잉 시작'}
            </button>
          )}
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
