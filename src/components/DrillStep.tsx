import { CircleCheck } from 'lucide-react';
import { useState } from 'react';
import { sameSentence, usesPattern } from '../lib/patterns';
import { buzz } from '../lib/speech';
import { useStore } from '../store';
import type { Lesson } from '../types';
import SpeakInput from './SpeakInput';
import { SpeakButton } from './ui';

const LEVEL = { core: '핵심', expand: '확장', natural: '실전' };

export default function DrillStep({ lesson, index, onNext }: { lesson: Lesson; index: number; onNext: () => void }) {
  const { addSentence } = useStore();
  const drill = lesson.drills[index];
  const [text, setText] = useState('');
  const [result, setResult] = useState<'idle' | 'miss' | 'pass'>('idle');
  const [showAnswer, setShowAnswer] = useState(false);

  const check = (sentence: string) => {
    // native_alt는 패턴 없이 말하는 표현도 있어 그대로 말하면 정답으로 인정합니다.
    if (usesPattern(sentence, lesson.match) || sameSentence(sentence, drill.native_alt)) {
      setText(sentence);
      setResult('pass');
      addSentence();
      buzz();
    } else setResult('miss');
  };

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
        <p className="font-bold text-sub">{index + 1} / {lesson.drills.length} {LEVEL[drill.level]}</p>
        <h1 className="mt-2 text-2xl font-extrabold leading-snug tracking-tight">{drill.ko}</h1>
        <p className="mt-2 text-sub">{drill.hint}</p>
        <p className="mt-4 inline-block rounded-xl bg-banana-soft px-3 py-1.5 font-bold">{lesson.target_pattern}</p>

        <div aria-live="polite" className="mt-6">
          {result === 'pass' && (
            <div className="rounded-2xl bg-leaf-soft p-4">
              <p className="flex items-center gap-2 font-bold text-leaf"><CircleCheck size={20} aria-hidden /> {usesPattern(text, lesson.match) ? '패턴 성공!' : '원어민처럼 말했어요!'}</p>
              <p lang="en" className="mt-2 text-lg font-semibold">{text}</p>
            </div>
          )}
          {result === 'miss' && (
            <p className="rounded-2xl bg-coral-soft p-4 leading-relaxed">
              <b>{lesson.target_pattern}</b> 패턴이 아직 안 들렸어요. 아래 문장을 고치거나 다시 말해보세요.
            </p>
          )}
        </div>

        {(showAnswer || result === 'pass') ? (
          <div className="mt-4 divide-y divide-line rounded-2xl border border-line px-4">
            <div className="flex items-center gap-3 py-3">
              <div className="flex-1">
                <p className="text-sm text-sub">모범 문장</p>
                <p lang="en" className="mt-0.5 text-lg font-bold">{drill.target_en}</p>
                <p className="mt-1 text-[0.9375rem] leading-relaxed">{drill.speaking_tip}</p>
              </div>
              <SpeakButton text={drill.target_en} />
            </div>
            <div className="flex items-center gap-3 py-3">
              <div className="flex-1">
                <p className="text-sm text-sub">원어민은 이렇게도</p>
                <p lang="en" className="mt-0.5 text-lg font-bold">{drill.native_alt}</p>
              </div>
              <SpeakButton text={drill.native_alt} />
            </div>
          </div>
        ) : (
          <button className="link-btn mt-2 text-sub" onClick={() => setShowAnswer(true)}>
            모범 문장 보기
          </button>
        )}
      </div>

      {result === 'pass' ? (
        <div className="pb-safe border-t border-line px-5 pt-3">
          <button autoFocus className="btn-main mb-3 w-full" onClick={onNext}>
            {index + 1 < lesson.drills.length ? '다음 문장' : '롤플레잉 시작'}
          </button>
        </div>
      ) : (
        <SpeakInput
          value={text}
          onChange={(t) => { setText(t); setResult('idle'); }}
          onSubmit={check}
          submitOnSpeechEnd
        />
      )}
    </>
  );
}
