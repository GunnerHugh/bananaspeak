import { Flag, Pause, Play, PlayCircle, SkipForward } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { shuffle } from '../lib/shuffle';
import { NORMAL, speak, stopSpeaking } from '../lib/speech';
import { useStore } from '../store';
import type { Line } from '../types';
import Beats from './Beats';
import Finish from './Finish';
import PlayerHeader from './PlayerHeader';

export interface RapidItem extends Line { badge?: string }
interface Props {
  label: string;
  title: string;
  seconds: number;
  /** 고정 목록이거나, 시작할 때마다 새로 만드는 함수 */
  items: RapidItem[] | (() => RapidItem[]);
  url?: string;
  /** 시작 화면에 더 넣을 내용 (예: 뼈대 문장 고르기) */
  setup?: ReactNode;
  onClose: () => void;
  backLabel: string;
}

const SPEEDS = [4, 3, 2, 1];
/** 정답을 보여 주는 시간. 긴 문장은 더 오래 */
const holdMs = (en: string) => Math.max(1800, en.length * 75);

/** 제한 시간 안에 소리 내어 말하고, 정답을 들으며 넘어가는 빠른 반복 훈련 */
export default function RapidRun({ label, title, seconds, items, url, setup, onClose, backLabel }: Props) {
  const { quiet, zeroText } = useStore().state.settings;
  const fixed = Array.isArray(items) ? items : null;
  const [pace, setPace] = useState(seconds);
  const [listen, setListen] = useState(false);
  const [size, setSize] = useState(fixed && fixed.length > 12 ? 10 : 0);
  const [run, setRun] = useState<RapidItem[] | null>(null);
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState(false);
  const [left, setLeft] = useState(seconds);
  const [paused, setPaused] = useState(false);
  const [missed, setMissed] = useState<RapidItem[]>([]);
  const item = run?.[at];

  useEffect(() => stopSpeaking, []);
  const start = (list: RapidItem[]) => { setMissed([]); setAt(0); setOpen(false); setPaused(false); setLeft(pace); setRun(list); };
  const deal = () => { const all = shuffle(fixed ?? (items as () => RapidItem[])()); start(size ? all.slice(0, size) : all); };

  // 1초씩 줄이다가 0이 되면 정답을 엽니다. 멈추면 그 자리에서 이어집니다.
  useEffect(() => {
    if (!item || open || paused) return;
    const timer = setTimeout(() => (left > 1 ? setLeft(left - 1) : setOpen(true)), 1000);
    return () => clearTimeout(timer);
  }, [item, open, paused, left]);
  useEffect(() => {
    if (item && !quiet && open !== listen) speak(item.en, NORMAL);
  }, [item, open, listen, quiet]);
  const next = () => { setAt(at + 1); setOpen(false); setLeft(pace); };
  useEffect(() => {
    if (!item || !open || paused) return;
    const timer = setTimeout(next, holdMs(item.en));
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item, open, paused]);

  const stuck = item && missed.includes(item);
  const option = (on: boolean) => `btn min-w-0 flex-1 border px-2 ${on ? 'border-ink bg-ink text-surface' : 'border-edge bg-surface'}`;

  return (
    <main className="pt-safe flex min-h-0 flex-1 flex-col">
      <PlayerHeader label={label} done={run ? Math.min(at, run.length) : 0} total={run?.length || 1} onClose={onClose} />
      {!run ? (
        <>
          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 pb-6">
            <div><h1 className="text-2xl font-extrabold">{title}</h1><p className="mt-1 text-sub">시간이 끝나기 전에 소리 내어 말하고, 정답을 들으며 비교해요. 채점은 하지 않으니 막힌 문장만 표시해 두세요.</p></div>
            {setup}
            <fieldset><legend className="mb-2 font-bold">제한 시간</legend><div className="flex flex-wrap gap-2">{SPEEDS.map((s) => <button key={s} aria-pressed={pace === s} className={option(pace === s)} onClick={() => setPace(s)}>{s}초</button>)}</div></fieldset>
            {fixed && fixed.length > 12 && (
              <fieldset><legend className="mb-2 font-bold">문장 수</legend><div className="flex flex-wrap gap-2">{[10, 20, 0].map((n) => <button key={n} aria-pressed={size === n} className={option(size === n)} onClick={() => setSize(n)}>{n || `전체 ${fixed.length}`}</button>)}</div></fieldset>
            )}
            {!quiet && (
              <fieldset><legend className="mb-2 font-bold">방향</legend><div className="flex flex-wrap gap-2">
                <button aria-pressed={!listen} className={option(!listen)} onClick={() => setListen(false)}>보고 말하기</button>
                <button aria-pressed={listen} className={option(listen)} onClick={() => setListen(true)}>듣고 뜻 떠올리기</button>
              </div></fieldset>
            )}
            {url && <a href={url} target="_blank" rel="noopener noreferrer" className="btn-line w-full"><PlayCircle size={18} aria-hidden /> 원본 강의 보기</a>}
          </div>
          <div className="pb-safe border-t border-line bg-surface px-5 pt-3"><button className="btn-main mb-3 w-full" onClick={deal}><Play size={18} className="fill-current" aria-hidden /> 시작</button></div>
        </>
      ) : item ? (
        <>
          <div tabIndex={0} role="region" aria-label="문제" className="grid min-h-0 flex-1 [align-content:safe_center] justify-items-center gap-4 overflow-y-auto px-5 text-center">
            {item.badge && <p className="rounded-full bg-ink px-5 py-2 text-xl font-extrabold text-surface">{item.badge}</p>}
            {listen && !open ? <p className="text-2xl font-extrabold">무슨 뜻일까요?</p> : <h1 className="text-2xl font-extrabold leading-snug">{item.ko}</h1>}
            {open ? (
              zeroText ? <p className="text-sub">소리를 따라 말해 보세요</p> : <p className="text-2xl font-bold leading-snug"><Beats text={item.en} /></p>
            ) : (
              <p className="grid h-20 w-20 place-items-center rounded-full bg-banana-soft text-4xl font-extrabold tabular-nums text-banana-deep" role="timer" aria-label={`${left}초 남음`}>{left}</p>
            )}
          </div>
          <div className="pb-safe border-t border-line bg-surface px-5 pt-3">
            <div className="mb-3 flex flex-wrap gap-2">
              <button className="btn-line flex-1 px-2" onClick={() => setPaused(!paused)}>{paused ? <Play size={18} aria-hidden /> : <Pause size={18} aria-hidden />} {paused ? '계속' : '멈춤'}</button>
              <button aria-pressed={Boolean(stuck)} className={`btn flex-1 border px-2 ${stuck ? 'border-ink bg-ground' : 'border-edge bg-surface'}`} onClick={() => setMissed(stuck ? missed.filter((m) => m !== item) : [...missed, item])}><Flag size={18} className={stuck ? 'fill-current' : ''} aria-hidden /> 막혔어요</button>
              <button className="btn-main flex-1 px-2" onClick={() => (open ? next() : setOpen(true))}><SkipForward size={18} aria-hidden /> {open ? '다음' : '정답'}</button>
            </div>
          </div>
        </>
      ) : (
        <Finish title={`${run.length}문장 완주!`} note={missed.length ? `${missed.length}문장에서 막혔어요.` : '막힌 문장이 없었어요.'} missed={missed}>
          {missed.length > 0 ? <button className="btn-main flex-1" onClick={() => start(shuffle(missed))}>막힌 것만 다시</button> : <button className="btn-main flex-1" onClick={deal}>한 번 더</button>}
          <button className="btn-line flex-1" onClick={onClose}>{backLabel}</button>
        </Finish>
      )}
    </main>
  );
}
