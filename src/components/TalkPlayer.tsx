import { Pause, Play, RotateCcw, SkipBack } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import TIMES from '../data/talkTimes.json';
import { talkFor } from '../data/talks';
import { playTalk, stopSpeaking, useSpeaking } from '../lib/speech';
import { useStore } from '../store';

const times = TIMES as Record<string, { file: string; seconds: number; starts: number[] }>;
/** 앱을 켠 동안 저절로 틀어 준 강의. 다시 들어왔을 때 또 떠들지 않습니다. */
const played = new Set<number>();

/** 레슨을 여는 짧은 말 강의. 지금 말하는 문장을 자막으로 보여 줍니다. */
export default function TalkPlayer({ day }: { day: number }) {
  const { quiet, autoVoice } = useStore().state.settings;
  const [lines] = useState(() => talkFor(day));
  const { file, seconds, starts } = times[day];
  const [at, setAt] = useState(0);
  const [phase, setPhase] = useState<'new' | 'begun' | 'ended'>('new');
  const [failed, setFailed] = useState(false);
  const alive = useRef(true);
  const playing = useSpeaking()?.text === `talk/${file}`;

  const play = (line: number) => {
    setFailed(false);
    setPhase('begun');
    setAt(line);
    playTalk(
      file,
      starts[line],
      (now) => setAt(Math.max(0, starts.filter((s) => s <= now + 0.05).length - 1)),
      () => setPhase('ended'),
    ).catch((error: Error) => {
      if (!alive.current) return;
      // 브라우저가 저절로 트는 것을 막았으면 오류가 아니라 시작 버튼을 보여 줍니다.
      if (error.name === 'NotAllowedError') setPhase('new');
      else setFailed(true);
    });
  };

  useEffect(() => {
    alive.current = true;
    if (autoVoice && !quiet && !played.has(day)) play(0);
    played.add(day);
    return () => {
      alive.current = false;
      stopSpeaking();
    };
    // 레슨을 열 때 한 번만
  }, []);

  const line = lines[at];
  return (
    <section aria-label="말로 듣는 강의" className="mb-3 rounded-3xl bg-ink p-5 text-surface">
      <p className="flex flex-wrap items-center justify-between gap-x-3 text-sm font-bold">
        <span>말로 듣는 30초 강의</span>
        <span className="tabular-nums">{phase === 'new' ? `${seconds}초` : `${at + 1} / ${lines.length}`}</span>
      </p>
      {phase === 'new' ? (
        <p className="mt-3 text-lg font-bold leading-snug">글로 읽기 전에, 선생님 설명부터 들어 보세요.</p>
      ) : (
        <div className="mt-3 min-h-28">
          <p lang={line.ko ? 'en' : 'ko'} className={`font-bold leading-snug ${line.ko ? 'text-2xl' : 'text-lg'}`}>{line.text}</p>
          {line.ko && <p className="mt-1">{line.ko}</p>}
        </div>
      )}
      <div className="mt-3 flex gap-1" aria-hidden>
        {lines.map((_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${phase !== 'new' && i <= at ? 'bg-banana' : 'bg-sub'}`} />)}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button className="btn-main min-w-0 flex-1" onClick={() => (playing ? stopSpeaking() : play(phase === 'ended' ? 0 : at))}>
          {playing ? <Pause size={18} className="fill-current" aria-hidden /> : phase === 'ended' ? <RotateCcw size={18} aria-hidden /> : <Play size={18} className="fill-current" aria-hidden />}
          {playing ? '잠깐 멈추기' : phase === 'ended' ? '다시 듣기' : phase === 'new' ? '강의 듣기' : '이어 듣기'}
        </button>
        {phase !== 'new' && (
          <button className="btn border border-surface px-4" onClick={() => play(Math.max(0, at - 1))} disabled={at === 0}>
            <SkipBack size={18} aria-hidden /> 앞 문장
          </button>
        )}
      </div>
      {failed && <p role="alert" className="mt-3 text-sm">소리를 불러오지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.</p>}
      <details className="mt-2">
        <summary className="flex min-h-12 cursor-pointer items-center text-sm font-bold underline underline-offset-4">전체 내용 글로 보기</summary>
        <div className="space-y-2 leading-relaxed">
          {lines.map((l, i) => <p key={i}>{l.ko ? <><b lang="en">{l.text}</b> {l.ko}</> : l.text}</p>)}
        </div>
      </details>
    </section>
  );
}
