import { CircleCheck, CircleX, Mic, PlayCircle, Shuffle } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { DIAGNOSTICS, type Diagnostic, type DiagnosticItem } from '../data/diagnostics';
import { sameVerbCore } from '../lib/coach';
import { sameSentence } from '../lib/patterns';
import { shuffle } from '../lib/shuffle';
import { buzz, NORMAL, speak, stopSpeaking } from '../lib/speech';
import { useStore } from '../store';
import type { WeakKey } from '../types';
import Finish from './Finish';
import PlayerHeader from './PlayerHeader';
import SpeakInput, { type SpeakInputHandle } from './SpeakInput';
import { SpeedButtons, SwitchRow } from './ui';
import { secondsText, useReaction } from './useReaction';
import { DrillDiff } from './WordDiff';

const MIX_SIZE = 10;
const mix = (): Diagnostic => ({ id: 'mix', title: '전체 랜덤 믹스', sides: [], url: '', stages: DIAGNOSTICS[1].stages, items: shuffle(DIAGNOSTICS.flatMap((d) => d.items)).slice(0, MIX_SIZE) });
export const bestOf = (arena: Record<string, number>, d: Diagnostic) => d.stages.filter((_, i) => (arena[`${d.id}-${i}`] ?? 0) >= 80).length;

interface Run { set: Diagnostic; stage: number; items: DiagnosticItem[] }
interface Mark { item: DiagnosticItem; right: boolean; fast: boolean }

function Question({ run, at, onMark, onNext }: { run: Run; at: number; onMark: (m: Mark) => void; onNext: () => void }) {
  const { state, addSentence, noteWeak } = useStore();
  const { quiet, verbFocus, autoMic } = state.settings;
  const { seconds } = run.set.stages[run.stage];
  const item = run.items[at];
  const input = useRef<SpeakInputHandle>(null);
  const reaction = useReaction(seconds, quiet);
  const [text, setText] = useState('');
  const [right, setRight] = useState<boolean | null>(null);

  const start = () => { flushSync(() => reaction.start()); input.current?.retry(); };
  // 두 번째 문제부터는 '다음 문제'를 누른 것이 준비됐다는 뜻이므로 바로 엽니다.
  const { start: open } = reaction;
  useEffect(() => { if (at > 0 && autoMic && !quiet) open(); }, [at, autoMic, quiet, open]);
  const settle = (ok: boolean) => {
    setRight(ok);
    onMark({ item, right: ok, fast: ok && reaction.fast });
    if (ok) buzz(); else noteWeak([item.weak]);
    if (!quiet) speak(item.en, NORMAL);
  };
  const check = (sentence: string) => {
    reaction.heard(sentence);
    setText(sentence);
    addSentence();
    settle(verbFocus ? sameVerbCore(sentence, item.en) : sameSentence(sentence, item.en));
  };

  return (
    <>
      <div tabIndex={0} role="region" aria-label="문제" className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
        <div className="card py-8 text-center">
          <p className="text-sm font-bold text-sub">{at + 1} / {run.items.length} · {seconds}초 안에 입 떼기</p>
          {reaction.started ? (
            <>
              <h1 className="mt-4 text-2xl font-extrabold leading-snug">{item.ko}</h1>
              {right === null && reaction.bar}
            </>
          ) : (
            <>
              <h1 className="mt-4 text-xl font-bold">준비되면 눌러요</h1>
              <button autoFocus className="btn-main mt-5 min-h-16 w-full text-lg" onClick={start}><Mic size={22} aria-hidden /> 문제 보고 바로 말하기</button>
            </>
          )}
        </div>
        <div aria-live="polite">
          {right !== null && (
            <div className="card mt-4">
              <p className={`flex items-center gap-2 font-extrabold ${right ? 'text-leaf' : 'text-coral'}`}>{right ? <CircleCheck size={20} aria-hidden /> : <CircleX size={20} aria-hidden />}{right ? '정답!' : '뼈대가 달라요'}</p>
              {reaction.took !== null && text && <p className="mt-1 text-sm text-sub">{secondsText(reaction.took)} 만에 입을 뗐어요{right && reaction.fast ? `. ${seconds}초 통과!` : ''}</p>}
              <div className="mt-2">{text ? <DrillDiff said={text} target={item.en} /> : <p lang="en" className="text-xl font-bold">{item.en}</p>}</div>
              <div className="mt-2 flex flex-wrap gap-2"><SpeedButtons text={item.en} /></div>
            </div>
          )}
        </div>
      </div>
      {right !== null && (
        <div className="pb-safe border-t border-line bg-surface px-5 pt-3"><button autoFocus className="btn-main mb-3 w-full" onClick={onNext}>{at + 1 < run.items.length ? '다음 문제' : '결과 보기'}</button></div>
      )}
      {reaction.started && right === null && <div className="bg-surface text-center"><button className="link-btn text-sub" onClick={() => settle(false)}>모르겠어요</button></div>}
      <SpeakInput ref={input} hidden={!reaction.started || right !== null} value={text} onChange={(t) => { reaction.heard(t); setText(t); }} onSubmit={check} submitOnSpeechEnd />
    </>
  );
}

/** 자가진단 아레나: 헷갈리는 두 뼈대를 점점 빠르게 번갈아 말하기 */
export default function ArenaPlayer({ initial, onClose, backLabel }: { initial?: string; onClose: () => void; backLabel: string }) {
  const { state, setSettings, finishArena } = useStore();
  const random = useMemo(mix, []);
  const [picked, setPicked] = useState<Diagnostic | null>(() => DIAGNOSTICS.find((d) => d.id === initial) ?? null);
  const [run, setRun] = useState<Run | null>(null);
  const [at, setAt] = useState(0);
  const [marks, setMarks] = useState<Mark[]>([]);
  useEffect(() => stopSpeaking, [at, run]);

  const start = (set: Diagnostic, stage: number) => {
    const items = set.stages[stage].shuffle ? shuffle(set.items) : set.items;
    setMarks([]);
    setAt(0);
    setRun({ set, stage, items });
  };
  const next = () => {
    if (run && at + 1 >= run.items.length) {
      // 정확히 말하고 제시간에 입을 뗀 문제만 점수가 됩니다. 한 번도 안 틀린 감각은 약점에서 덜어 냅니다.
      const wrong = new Set<WeakKey>(marks.filter((m) => !m.right).map((m) => m.item.weak));
      const clean = [...new Set(marks.map((m) => m.item.weak))].filter((k) => !wrong.has(k));
      finishArena(`${run.set.id}-${run.stage}`, Math.round((marks.filter((m) => m.fast).length / run.items.length) * 100), clean);
    }
    setAt(at + 1);
  };

  const done = run !== null && at >= run.items.length;
  const back = () => (run && !done ? setRun(null) : picked && !initial ? (setRun(null), setPicked(null)) : onClose());

  return (
    <main className="pt-safe flex min-h-0 flex-1 flex-col">
      <PlayerHeader label={run ? run.set.stages[run.stage].label : '자가진단'} done={run ? at : 0} total={run?.items.length ?? 1} onClose={back} />
      {run && !done ? (
        <Question key={`${run.stage}-${at}`} run={run} at={at} onMark={(m) => setMarks((all) => [...all, m])} onNext={next} />
      ) : run ? (
        <Finish
          title={`${run.items.length}개 중 ${marks.filter((m) => m.right).length}개 정답`}
          note={`${run.set.stages[run.stage].seconds}초 안에 말한 정답은 ${marks.filter((m) => m.fast).length}개예요. 80%를 넘으면 단계를 통과해요.`}
          missed={marks.filter((m) => !m.right).map((m) => m.item)}
        >
          {run.stage + 1 < run.set.stages.length && <button className="btn-main flex-1" onClick={() => start(run.set, run.stage + 1)}>다음 단계: {run.set.stages[run.stage + 1].label}</button>}
          <button className="btn-line flex-1" onClick={() => start(run.set, run.stage)}>다시 하기</button>
          <button className="btn w-full text-sub" onClick={onClose}>{backLabel}</button>
        </Finish>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
          <h1 className="text-2xl font-extrabold">{picked ? picked.title : '자가진단 아레나 (A vs B)'}</h1>
          <p className="mt-1 text-sub">{picked?.sides.length ? picked.sides.join(' vs ') : '한글을 보자마자 맞는 뼈대로 말해요.'}</p>
          <SwitchRow label="동사 집중 채점" description="관사 a/the와 전치사 to는 빠져도 정답" checked={state.settings.verbFocus} onChange={(verbFocus) => setSettings({ verbFocus })} className="my-2" />
          {picked ? (
            <>
              <ul className="space-y-2">
                {picked.stages.map((s, i) => {
                  const best = state.arena[`${picked.id}-${i}`];
                  return (
                    <li key={s.label}>
                      <button className="card press flex min-h-16 w-full items-center gap-3 text-left" onClick={() => start(picked, i)}>
                        <span className="min-w-0 flex-1"><b className="block">{i + 1}단계 · {s.label}</b><span className="text-sm text-sub">{s.seconds}초 안에 입 떼기, {picked.items.length}문제{s.shuffle ? ', 순서 섞기' : ''}</span></span>
                        <span className={`font-bold tabular-nums ${best >= 80 ? 'text-leaf' : 'text-sub'}`}>{best === undefined ? '도전' : `최고 ${best}%`}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {picked.url && <a href={picked.url} target="_blank" rel="noopener noreferrer" className="btn-line mt-4 w-full"><PlayCircle size={18} aria-hidden /> 원본 강의 보기</a>}
            </>
          ) : (
            <ul className="space-y-2">
              {[random, ...DIAGNOSTICS].map((d) => (
                <li key={d.id}>
                  <button className="card press flex min-h-16 w-full items-center gap-3 text-left" onClick={() => setPicked(d)}>
                    {d.id === 'mix' && <Shuffle size={20} className="shrink-0" aria-hidden />}
                    <span className="min-w-0 flex-1"><b className="block">{d.title}</b>{d.id === 'mix' && <span className="text-sm text-sub">8세트에서 {MIX_SIZE}문제</span>}</span>
                    <span className="shrink-0 font-bold tabular-nums text-sub" role="img" aria-label={`${d.stages.length}단계 중 ${bestOf(state.arena, d)}단계 통과`}>{bestOf(state.arena, d)}/{d.stages.length}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </main>
  );
}
