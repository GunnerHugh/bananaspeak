import { Play, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { dueCards, dueLabel } from '../lib/srs';
import { useStore } from '../store';
import type { NoteCard } from '../types';
import CorrectionCard from './CorrectionCard';
import { useFeedback } from './Feedback';

function Note({ card, onRemove }: { card: NoteCard; onRemove: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="card">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-sm text-sub">{dueLabel(card)}, {card.source}, {card.target_pattern}</p>
          <p lang="en" className="mt-1 text-lg font-semibold">{card.user_original}</p>
        </div>
        <button className="icon-btn -mr-2 -mt-2 text-sub" onClick={onRemove} aria-label={`삭제: ${card.user_original}`}>
          <Trash2 size={19} aria-hidden />
        </button>
      </div>
      {open ? (
        <div className="mt-3"><CorrectionCard r={card} /></div>
      ) : (
        <button className="link-btn text-sm" onClick={() => setOpen(true)}>고친 문장 보기</button>
      )}
    </li>
  );
}

export default function Notebook({ onGoHome, onReview }: { onGoHome: () => void; onReview: () => void }) {
  const { state, removeCard, restoreCard } = useStore();
  const { snack } = useFeedback();
  const due = dueCards(state.cards);
  const later = state.cards.filter((c) => !due.includes(c)).sort((a, b) => a.nextReviewAt - b.nextReviewAt);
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
          {due.length > 0 ? (
            <button onClick={onReview} className="press flex min-h-16 w-full items-center gap-3 rounded-2xl bg-banana px-5 text-left text-banana-on">
              <span className="flex-1 text-lg font-extrabold">오늘 복습할 표현 {due.length}개</span>
              <Play size={20} className="fill-current" aria-hidden />
            </button>
          ) : (
            <p className="card font-bold">오늘 복습은 다 했어요</p>
          )}
          {[{ title: '오늘 복습', cards: due }, { title: '다음에 복습', cards: later }].map(({ title, cards }) =>
            cards.length > 0 && (
              <section key={title} className="mt-6">
                <h2 className="mb-2 font-extrabold">{title}</h2>
                <ul className="space-y-3">{cards.map((c) => <Note key={c.id} card={c} onRemove={() => remove(c)} />)}</ul>
              </section>
            ),
          )}
        </>
      )}
    </div>
  );
}
