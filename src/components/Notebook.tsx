import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../store';
import type { NoteCard } from '../types';
import CorrectionCard from './CorrectionCard';
import { useFeedback } from './Feedback';

function Note({ card, onRemove }: { card: NoteCard; onRemove: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="border-b border-line py-4">
      <div className="flex items-start gap-2">
        <div className="flex-1">
          <p className="text-sm text-sub">
            {card.source}, {card.target_pattern}
          </p>
          <p lang="en" className="mt-1 text-lg font-semibold">{card.user_original}</p>
        </div>
        <button className="icon-btn text-sub" onClick={onRemove} aria-label={`삭제: ${card.user_original}`}>
          <Trash2 size={19} aria-hidden />
        </button>
      </div>
      {open ? (
        <div className="mt-3">
          <CorrectionCard r={card} hideOriginal />
        </div>
      ) : (
        <button className="btn-line mt-3 w-full" onClick={() => setOpen(true)}>고쳐 말해본 뒤 확인하기</button>
      )}
    </li>
  );
}

export default function Notebook({ onGoHome }: { onGoHome: () => void }) {
  const { state, removeCard, restoreCard } = useStore();
  const { snack } = useFeedback();
  const remove = (card: NoteCard) => {
    removeCard(card.id);
    snack({ text: '카드를 삭제했어요', action: { label: '실행 취소', run: () => restoreCard(card) } });
  };
  return (
    <div className="px-5 pb-24">
      <h1 className="flex min-h-16 items-center text-xl font-extrabold">오답노트</h1>
      {state.cards.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-lg font-bold">아직 교정받은 문장이 없어요</p>
          <p className="mb-6 mt-2 text-sub">롤플레잉에서 고친 문장이 여기에 자동으로 모여요.</p>
          <button className="btn-main" onClick={onGoHome}>레슨 하러 가기</button>
        </div>
      ) : (
        <>
          <p className="text-sub">교정받은 문장 {state.cards.length}개. 먼저 소리 내어 고쳐보고 답을 확인하세요.</p>
          <ul>{state.cards.map((c) => <Note key={c.id} card={c} onRemove={() => remove(c)} />)}</ul>
        </>
      )}
    </div>
  );
}
