import { useMemo } from 'react';
import { DAILY_MOVES, HOW_QUESTIONS, PUT_TAKE_GET } from '../data/decks';
import { HGT_QUIZ, US_EXPRESSIONS } from '../data/shortsSeed';
import ArenaPlayer from './ArenaPlayer';
import DramaPlayer from './DramaPlayer';
import NounQuiz from './NounQuiz';
import RapidRun, { type RapidItem } from './RapidRun';
import QuickCards from './QuickCards';
import TwoSecondDrill from './TwoSecondDrill';
import WarmupPlayer from './WarmupPlayer';

export interface Deck { id: string; title: string; note: string; seconds: number; items: RapidItem[]; url?: string }

/** 하루 동작에는 매번 내 할 일(I'm gonna)과 부탁(Can you)을 섞어 붙입니다. */
const moves = (): RapidItem[] =>
  DAILY_MOVES.map((m, i) => (i % 2 ? { badge: '부탁', ko: `${m.ko} → 해 줄래?`, en: `Can you ${m.en.replace(/\bmy\b/g, 'your')}?` } : { badge: '내 할 일', ko: `${m.ko} → 할 거야`, en: `I'm gonna ${m.en}.` }));

export const DECKS: Deck[] = [
  { id: 'moves', title: '하루 동작 78개', note: "I'm gonna / Can you에 끼우기", seconds: 3, items: moves() },
  { id: 'ptg', title: 'Put · Take · Get 48패턴', note: '손으로 쓱 vs 애써서 겨우', seconds: 3, items: PUT_TAKE_GET },
  { id: 'how', title: 'How 만능 질문 50개', note: '날만 갈아 끼우기', seconds: 2, items: HOW_QUESTIONS },
  { id: 'hgt', title: HGT_QUIZ.title, note: '3초 카운트다운', seconds: 3, items: HGT_QUIZ.items, url: HGT_QUIZ.url },
  ...US_EXPRESSIONS.map((s) => ({ id: s.id, title: `미국 표현 ${s.title}`, note: '10문항', seconds: 3, items: s.items })),
];

interface Props { id: string; onClose: () => void; backLabel?: string; onLesson?: (day: number) => void }

/** 특화 훈련을 여는 문. id는 'vary', 'nouns', 'drama', 'cards', 'warmup', 'arena', 'arena:d3', 'deck:how' */
export default function Training({ id, onClose, backLabel = '홈으로', onLesson }: Props) {
  const [kind, which] = id.split(':');
  const deck = useMemo(() => DECKS.find((d) => d.id === which), [which]);
  const common = { onClose, backLabel };
  if (kind === 'deck' && deck) return <RapidRun key={id} label="퀵 루프" title={deck.title} seconds={deck.seconds} items={deck.items} url={deck.url} {...common} />;
  if (kind === 'vary') return <TwoSecondDrill {...common} />;
  if (kind === 'nouns') return <NounQuiz {...common} />;
  if (kind === 'drama') return <DramaPlayer {...common} />;
  if (kind === 'warmup') return <WarmupPlayer {...common} />;
  if (kind === 'cards') return <QuickCards onLesson={onLesson} {...common} />;
  return <ArenaPlayer initial={which} {...common} />;
}
