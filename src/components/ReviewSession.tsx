import { Check, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { buzz } from '../lib/speech';
import { dueCards } from '../lib/srs';
import { useStore } from '../store';
import type { NoteCard } from '../types';
import CorrectionCard from './CorrectionCard';
import PlayerHeader from './PlayerHeader';
import SpeakInput from './SpeakInput';
import { useWarmMic } from './useWarmMic';
import { DrillDiff } from './WordDiff';

function Front({ card }: { card: NoteCard }) {
  if (card.meaning_ko)
    return (
      <>
        <p className="font-bold text-sub">영어로 말해보세요</p>
        <h1 className="mt-2 text-2xl font-extrabold leading-snug tracking-tight">{card.meaning_ko}</h1>
      </>
    );
  return (
    <>
      <p className="font-bold text-sub">이 문장을 자연스럽게 고쳐 말해보세요</p>
      <h1 lang="en" className="mt-2 text-2xl font-extrabold leading-snug tracking-tight">{card.user_original}</h1>
      {card.situation_ko && <p className="card mt-4"><span className="block text-sm text-sub">이런 말을 들었을 때</span>{card.situation_ko}</p>}
    </>
  );
}

/** 오늘 복습할 카드를 한 장씩: 상황 보기 → 말하기 → 답 확인 → 기억남/헷갈림 */
export default function ReviewSession({ onClose }: { onClose: () => void }) {
  const { state, gradeCard, addSentence } = useStore();
  // 도중에 헷갈린 카드는 맨 뒤로 보내 이번에 한 번 더 봅니다.
  const [queue, setQueue] = useState(() => dueCards(state.cards));
  const [total] = useState(queue.length);
  const [text, setText] = useState('');
  const warm = useWarmMic();
  const [open, setOpen] = useState(false);
  const card = queue[0];

  const reveal = (sentence: string) => {
    setText(sentence);
    setOpen(true);
    if (sentence) addSentence();
  };
  const grade = (remembered: boolean) => {
    warm();
    gradeCard(card.id, remembered);
    if (remembered) buzz();
    setQueue(([first, ...rest]) => (remembered ? rest : [...rest, first]));
    setText('');
    setOpen(false);
  };

  return (
    <main className="pt-safe flex min-h-0 flex-1 flex-col">
      <PlayerHeader label="복습" done={total - queue.length} total={total} onClose={onClose} />
      {!card ? (
        <div className="grid flex-1 place-content-center px-8 text-center">
          <h1 className="text-2xl font-extrabold">오늘 복습 끝!</h1>
          <p className="mb-6 mt-2 text-sub">표현 {total}개를 다시 꺼내 말했어요. 잊을 때쯤 또 알려드릴게요.</p>
          <button className="btn-main" onClick={onClose}>오답노트로</button>
        </div>
      ) : (
        <>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
            <Front card={card} />
            <p className="mt-4 inline-block rounded-xl bg-banana-soft px-3 py-1.5 font-bold">{card.target_pattern}</p>
            {open ? (
              <div className="mt-4 space-y-4" aria-live="polite">
                {text && <div className="card"><p className="mb-1 text-sm text-sub">방금 말한 문장</p><DrillDiff said={text} target={card.native_upgrade} /></div>}
                <CorrectionCard key={card.id} r={card} />
              </div>
            ) : (
              <button className="link-btn mt-2 block text-sub" onClick={() => reveal('')}>정답 보기</button>
            )}
          </div>
          {open ? (
            <div className="pb-safe border-t border-line bg-surface px-5 pt-3">
              <div className="mb-3 flex flex-wrap gap-2">
                <button className="btn-line min-h-14 flex-1" onClick={() => grade(false)}><RotateCcw size={18} aria-hidden /> 헷갈림</button>
                <button className="btn min-h-14 flex-1 bg-mint text-banana-on" onClick={() => grade(true)}><Check size={20} strokeWidth={3} aria-hidden /> 기억남</button>
              </div>
            </div>
          ) : (
            <SpeakInput key={`${card.id}-${queue.length}`} value={text} onChange={setText} onSubmit={reveal} submitOnSpeechEnd />
          )}
        </>
      )}
    </main>
  );
}
