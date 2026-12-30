import { CircleCheck, EyeOff, Lightbulb, Mic, Pencil, Timer, Volume2, Zap } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { FEELING_MAP } from '../data/feelingMap';
import { weakKeyOf } from '../data/weakness';
import { judge } from '../lib/coach';
import { closest, diffWords } from '../lib/diff';
import { firstChunk } from '../lib/rhythm';
import { buzz, NORMAL, speak } from '../lib/speech';
import { useStore } from '../store';
import type { DrillItem, DrillLevel, FeelingKey } from '../types';
import Beats from './Beats';
import SpeakInput, { type SpeakInputHandle } from './SpeakInput';
import { secondsText, useReaction } from './useReaction';
import { SpeedButtons } from './ui';
import { DrillDiff } from './WordDiff';

const LEVEL_BADGE: Record<DrillLevel, { label: string; style: string }> = {
  core: { label: 'Core · 뼈대', style: 'bg-slate-100 text-slate-700 border-slate-200' },
  expand: { label: 'Expand · 확장', style: 'bg-sky-100 text-sky-800 border-sky-200' },
  natural: { label: 'Natural · 원어민 압축', style: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
};
const LEVEL_KO: Record<DrillLevel, string> = { core: '뼈대', expand: '확장', natural: '원어민 압축' };
const REFLEX_SECONDS = 2;

/** 말해 본 뒤에 여는 원리와 정답 */
function Reveal({ drill, feelingKey, zero }: { drill: DrillItem; feelingKey: FeelingKey; zero: boolean }) {
  const feeling = FEELING_MAP[feelingKey];
  if (zero)
    return (
      <div className="card">
        <p className="font-bold">정답 소리</p>
        <div className="mt-2 flex flex-wrap gap-2"><SpeedButtons text={drill.target_en} label="정답" /></div>
        <p className="mt-3 font-bold">더 짧은 원어민 소리</p>
        <div className="mt-2 flex flex-wrap gap-2"><SpeedButtons text={drill.native_alt} label="원어민 표현" /></div>
      </div>
    );
  return (
    <div className="card">
      <p className="text-xl font-bold"><Beats text={drill.target_en} /></p>
      <div className="mt-2 flex flex-wrap gap-2"><SpeedButtons text={drill.target_en} /></div>
      <p className="mt-3 text-sm font-bold text-leaf">원어민 압축</p>
      <p className="font-bold"><Beats text={drill.native_alt} /></p>
      <div className="mt-2 flex flex-wrap gap-2"><SpeedButtons text={drill.native_alt} /></div>
      <p className="mt-3 flex gap-2 leading-relaxed"><Volume2 size={18} className="mt-1 shrink-0" aria-hidden /> {drill.speaking_tip}</p>
      <p className="mt-3 border-t border-line pt-3 leading-relaxed"><b>{feeling.pattern}</b> {feeling.coreFeeling}</p>
    </div>
  );
}

interface Props {
  drill: DrillItem;
  feelingKey: FeelingKey;
  index: number;
  total: number;
  nextLabel: string;
  onNext: () => void;
}

/** 상황만 보고 먼저 말하기 → 결과 → 원리와 정답 공개 */
export default function DrillStep({ drill, feelingKey, index, total, nextLabel, onNext }: Props) {
  const { state, addSentence, noteWeak, setSettings } = useStore();
  const { zeroText: zero, reflex, accent, quiet, autoMic } = state.settings;
  const badge = LEVEL_BADGE[drill.level];
  const [text, setText] = useState('');
  const [result, setResult] = useState<'idle' | 'miss' | 'pass' | 'gaveUp'>('idle');
  const [verdict, setVerdict] = useState<ReturnType<typeof judge> | null>(null);
  const [chunk, setChunk] = useState(false);
  const input = useRef<SpeakInputHandle>(null);
  const reaction = useReaction(REFLEX_SECONDS, quiet);
  /** 글자만 고쳐 다시 낸 문장은 오늘 말한 수에 또 더하지 않습니다. */
  const counted = useRef(false);
  /** 약점은 문장마다 한 번만 셉니다. */
  const noted = useRef(false);
  // 두 번째 문장부터는 '다음 문장'을 누른 것이 준비됐다는 뜻이므로 바로 엽니다.
  const { start: open } = reaction;
  const flows = index > 0 && autoMic && !quiet;
  useEffect(() => { if (flows) open(); }, [flows, open]);
  const covered = reflex && !reaction.started && result === 'idle';

  const weak = (key: FeelingKey) => {
    if (!noted.current) noteWeak([weakKeyOf(key)]);
    noted.current = true;
  };
  const hear = (t: string) => { reaction.heard(t); setText(t); setResult('idle'); };
  const check = (sentence: string) => {
    reaction.heard(sentence);
    setText(sentence);
    const v = judge(sentence, drill, feelingKey);
    setVerdict(v);
    setResult(v.pass ? 'pass' : 'miss');
    if (!counted.current) addSentence();
    counted.current = true;
    if (v.pass) buzz();
    else weak(v.mistake?.key ?? feelingKey);
  };
  const giveUp = () => {
    weak(feelingKey);
    setResult('gaveUp');
    if (!quiet) speak(drill.target_en, NORMAL);
  };
  // 아이폰은 누른 순간에만 마이크를 열어 주므로, 상황 공개와 마이크 켜기를 한 번의 탭에서 처리합니다.
  const start = () => {
    flushSync(() => reaction.start());
    input.current?.retry();
  };
  const retry = () => {
    counted.current = false;
    if (reflex) flushSync(() => reaction.start());
    input.current?.retry();
  };

  const target = closest(text, [drill.target_en, drill.native_alt]);
  const { ops, score } = diffWords(text, target);
  const words = ops.filter((o) => o.type !== 'extra');
  const chips = [
    { key: 'zeroText', on: zero, label: '눈 감고 소리로만 듣기 (Zero-Text)', icon: EyeOff },
    { key: 'reflex', on: reflex, label: '2초 반사', icon: Timer },
    { key: 'accent', on: accent, label: '전반부 가속화', icon: Zap },
  ] as const;

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
        <div className="card">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${badge.style}`}>{zero ? LEVEL_KO[drill.level] : badge.label}</span>
            <span className="rounded-full bg-banana-soft px-2.5 py-0.5 text-xs font-bold text-banana-deep">{drill.feeling_cue}</span>
            <span className="ml-auto text-sm font-bold tabular-nums text-sub">{index + 1} / {total}</span>
          </div>
          {covered ? (
            <div className="py-6 text-center">
              <h1 className="text-lg font-bold">2초 안에 입을 떼 보세요</h1>
              <p className="mt-1 text-sub">누르면 상황이 보이고 바로 {quiet ? '입력할 수 있어요' : '마이크가 켜져요'}.</p>
              <button className="btn-main mt-4 min-h-14 w-full" onClick={start}><Timer size={20} aria-hidden /> 시작</button>
            </div>
          ) : (
            <>
              <h1 className="mt-3 text-2xl font-extrabold leading-snug tracking-tight">{drill.ko_prompt}</h1>
              {reflex && reaction.started && result === 'idle' && reaction.bar}
              <p className="mt-1.5 text-sub">느낌 힌트: {drill.hint}</p>
              {result === 'idle' && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button className={`btn min-w-0 flex-1 border px-3 text-sm ${chunk ? 'border-ink bg-ground' : 'border-edge bg-surface'}`} aria-pressed={zero ? undefined : chunk}
                    onClick={() => (zero ? speak(firstChunk(drill.target_en), NORMAL) : setChunk(!chunk))}>
                    <Lightbulb size={17} className="shrink-0" aria-hidden /> 첫 덩어리 {zero ? '듣기' : '보기'}
                  </button>
                  <button className="btn min-w-0 flex-1 px-3 text-sm text-sub" onClick={giveUp}>모르겠어요</button>
                </div>
              )}
              {chunk && !zero && result === 'idle' && <p lang="en" className="mt-3 rounded-xl bg-ground px-4 py-3 text-lg font-bold">{firstChunk(drill.target_en)} …</p>}
            </>
          )}
        </div>

        {result === 'idle' && (
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="연습 방식">
            {chips.filter((c) => !(zero && c.key === 'accent')).map(({ key, on, label, icon: Icon }) => (
              <button key={key} aria-pressed={on} onClick={() => { setSettings({ [key]: !on }); if (key === 'reflex') reaction.reset(); }}
                className={`btn border px-3 text-sm ${on ? 'border-ink bg-ink text-surface' : 'border-edge bg-surface'}`}>
                <Icon size={16} className="shrink-0" aria-hidden /> {label}
              </button>
            ))}
          </div>
        )}

        <div aria-live="polite" className="mt-4 space-y-3 empty:hidden">
          {(result === 'pass' || result === 'miss') && (
            <div className="card">
              {result === 'pass' ? (
                <p className="flex items-center gap-2 font-bold text-leaf"><CircleCheck size={20} aria-hidden /> {score === 1 ? '완벽해요!' : '뼈대 성공!'}</p>
              ) : verdict?.mistake && !zero ? (
                <p className="leading-relaxed"><b className="block text-coral">{FEELING_MAP[verdict.mistake.key].cueBadge}</b>{verdict.mistake.why}</p>
              ) : (
                <p className="font-bold">조금 달라요. {zero ? '소리를 듣고 다시 말해 보세요.' : '표시된 말을 챙겨 보세요.'}</p>
              )}
              {reflex && reaction.took !== null && (
                <p className={`mt-1 text-sm font-bold ${reaction.fast ? 'text-leaf' : 'text-sub'}`}>{secondsText(reaction.took)} 만에 입을 뗐어요{reaction.fast ? '. 2초 통과!' : ''}</p>
              )}
              {zero ? (
                <p className="mt-1 tabular-nums">단어 {words.length}개 중 {words.filter((o) => o.type === 'same').length}개가 맞았어요.</p>
              ) : (
                <div className="mt-2"><DrillDiff said={text} target={target} /></div>
              )}
            </div>
          )}
          {result !== 'idle' && <Reveal drill={drill} feelingKey={feelingKey} zero={zero} />}
        </div>
      </div>

      {result !== 'idle' && (
        <div className="pb-safe border-t border-line bg-surface px-5 pt-3">
          <div className="flex flex-wrap gap-2">
            {!zero && result !== 'gaveUp' && <button className="btn-line flex-1 px-2" onClick={() => input.current?.edit()}><Pencil size={18} aria-hidden /> 글자 고치기</button>}
            <button className={`${result !== 'pass' ? 'btn-main' : 'btn-line'} flex-1 px-2`} onClick={retry}><Mic size={18} aria-hidden /> {result === 'gaveUp' ? '따라 말하기' : '다시 말하기'}</button>
          </div>
          {/* 음성 인식이 계속 틀려도 막히지 않도록 못 맞힌 문장도 넘어갈 수 있습니다. */}
          <button autoFocus={result === 'pass'} className={`${result === 'pass' ? 'btn-main' : 'btn text-sub'} mt-2 w-full`} onClick={onNext}>
            {result !== 'pass' && '넘어가기: '}{nextLabel}
          </button>
          <div className="h-3" />
        </div>
      )}
      <SpeakInput ref={input} hidden={result !== 'idle' || covered} blind={zero} value={text} onChange={hear} onSubmit={check} submitOnSpeechEnd />
    </>
  );
}
