import { useEffect, useRef, useState } from 'react';
import { NOUNS, type NounCard } from '../data/nouns';
import { shuffle } from '../lib/shuffle';
import { buzz, NORMAL, speak, stopSpeaking } from '../lib/speech';
import { useStore } from '../store';
import Finish from './Finish';
import PlayerHeader from './PlayerHeader';
import { SpeedButtons } from './ui';

const LIMIT_MS = 1000;
const SWIPE_PX = 60;

/** 보자마자 1초 안에: 잘라도 같은 성질(안 셈)인지, 하나하나 다른 것(셈)인지 */
export default function NounQuiz({ onClose, backLabel }: { onClose: () => void; backLabel: string }) {
  const { state, noteWeak } = useStore();
  const [cards, setCards] = useState(() => shuffle(NOUNS));
  const [at, setAt] = useState(0);
  const [answer, setAnswer] = useState<{ right: boolean; ms: number } | null>(null);
  const [wrong, setWrong] = useState<NounCard[]>([]);
  const [fast, setFast] = useState(0);
  const shown = useRef(Date.now());
  const from = useRef<number | null>(null);
  const card = cards[at];

  useEffect(() => { shown.current = Date.now(); }, [at, cards]);
  useEffect(() => stopSpeaking, []);

  const choose = (counted: boolean) => {
    if (answer || !card) return;
    const ms = Date.now() - shown.current;
    const right = counted === card.counted;
    setAnswer({ right, ms });
    if (right) { buzz(); if (ms <= LIMIT_MS) setFast(fast + 1); }
    else { setWrong([...wrong, card]); noteWeak(['same_stuff']); }
    if (!state.settings.quiet) speak(card.en, NORMAL);
  };
  const next = () => { setAnswer(null); setAt(at + 1); };
  const again = (list: NounCard[]) => { setCards(shuffle(list)); setAt(0); setAnswer(null); setWrong([]); setFast(0); };

  return (
    <main className="pt-safe flex min-h-0 flex-1 flex-col">
      <PlayerHeader label="셀까 말까" done={at} total={cards.length} onClose={onClose} />
      {!card ? (
        <Finish title={`${cards.length}개 중 ${cards.length - wrong.length}개 정답`} note={`그중 ${fast}개는 1초 안에 골랐어요.`} missed={wrong.map((w) => ({ ko: `${w.ko}: ${w.counted ? '셈' : '안 셈'}`, en: w.en }))} missedTitle="다시 볼 말">
          <button className="btn-main flex-1" onClick={() => again(wrong.length ? wrong : NOUNS)}>{wrong.length ? '틀린 것만 다시' : '한 번 더'}</button>
          <button className="btn-line flex-1" onClick={onClose}>{backLabel}</button>
        </Finish>
      ) : (
        <>
          <div tabIndex={0} role="region" aria-label="문제" className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
            <h1 className="text-center font-bold text-sub">잘라도 같은 성질인가요?</h1>
            <div
              className="mt-3 touch-pan-y select-none rounded-3xl border border-line bg-surface px-5 py-10 text-center"
              onPointerDown={(e) => { from.current = e.clientX; }}
              onPointerUp={(e) => {
                const moved = from.current === null ? 0 : e.clientX - from.current;
                from.current = null;
                if (Math.abs(moved) > SWIPE_PX) choose(moved > 0);
              }}
            >
              <p lang="en" className="break-words text-4xl font-extrabold">{card.word}</p>
              <p className="mt-2 text-lg text-sub">{card.ko}</p>
              {!answer && <div className="mx-auto mt-5 h-2 max-w-40 overflow-hidden rounded-full bg-ground ring-1 ring-inset ring-edge" aria-hidden><div key={card.id} className="countdown h-full rounded-full bg-banana" style={{ animationDuration: `${LIMIT_MS}ms` }} /></div>}
            </div>
            <div aria-live="polite">
              {answer && (
                <div className="card mt-4">
                  <p className={`font-extrabold ${answer.right ? 'text-leaf' : 'text-coral'}`}>{answer.right ? (answer.ms <= LIMIT_MS ? '1초 안에 정답!' : '정답! 다음엔 더 빨리') : `아쉬워요. 정답은 '${card.counted ? '셈' : '안 셈'}'`}</p>
                  <p className="mt-1 leading-relaxed">{card.why}</p>
                  <p lang="en" className="mt-3 text-lg font-bold">{card.en}</p>
                  <p className="text-sub">{card.exampleKo}</p>
                  <div className="mt-2 flex flex-wrap gap-2"><SpeedButtons text={card.en} /></div>
                </div>
              )}
            </div>
          </div>
          <div className="pb-safe border-t border-line bg-surface px-5 pt-3">
            {answer ? (
              <button className="btn-main mb-3 w-full" onClick={next} autoFocus>다음</button>
            ) : (
              <div className="mb-3 grid grid-cols-2 gap-2">
                <button className="btn-line min-h-16 px-2" onClick={() => choose(false)}>← 안 셈(균질)</button>
                <button className="btn-line min-h-16 px-2" onClick={() => choose(true)}>셈(개별) →</button>
              </div>
            )}
          </div>
        </>
      )}
    </main>
  );
}
