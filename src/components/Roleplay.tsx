import { Check, ChevronDown, Star, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { askTutor, CLOSING } from '../lib/aiTutor';
import { useHasTutor } from '../lib/claude';
import { sameSentence, usesPattern } from '../lib/patterns';
import { buzz, NORMAL, SLOW, speak, stopSpeaking } from '../lib/speech';
import { useStore } from '../store';
import type { Line, Mission, FeelingKey, TutorResponse } from '../types';
import { weakKeyOf } from '../data/weakness';
import CorrectionCard from './CorrectionCard';
import SpeakInput from './SpeakInput';
import { SpeakButton } from './ui';

const REPORT_DELAY_MS = 5000;

type Message =
  | { kind: 'tutor'; line: Line }
  | { kind: 'user'; text: string }
  | { kind: 'feedback'; r: TutorResponse }
  | { kind: 'notice'; text: string };

function TutorBubble({ line }: { line: Line }) {
  const [ko, setKo] = useState(false);
  return (
    <div className="flex max-w-[92%] items-start gap-2">
      <div className="rounded-3xl rounded-tl-md border border-line bg-surface px-4 py-3">
        <p lang="en" className="text-[1.0625rem] leading-snug">{line.en}</p>
        {ko && <p className="mt-1.5 text-[0.9375rem] text-sub">{line.ko}</p>}
        <button className="press -mb-3 min-h-12 text-sm font-bold text-sub" onClick={() => setKo(!ko)} aria-expanded={ko}>
          {ko ? '해석 숨기기' : '해석 보기'}
        </button>
      </div>
      <SpeakButton text={line.en} />
    </div>
  );
}

function Feedback({ r }: { r: TutorResponse }) {
  const upgraded = r.native_upgrade.trim() !== '' && !sameSentence(r.native_upgrade, r.user_original);
  if (!r.is_correct || (upgraded && (r.pattern_used || r.error_type === 'nuance'))) return <CorrectionCard r={r} />;
  return <p className="card text-[0.9375rem] leading-relaxed">{r.korean_explanation}</p>;
}

function PatternBoard({ mission, used }: { mission: Mission; used: FeelingKey[] }) {
  const [open, setOpen] = useState(true);
  const [picked, setPicked] = useState<FeelingKey | null>(null);
  const [showSample, setShowSample] = useState(false);
  const hint = mission.patterns.find((p) => p.key === picked);

  // 힌트를 보던 패턴을 써내면 힌트를 접습니다.
  useEffect(() => setPicked(null), [used.length]);
  return (
    <div className="mx-5 max-h-[45%] shrink-0 overflow-y-auto rounded-2xl bg-banana-soft px-4 py-1.5">
      <div className="flex items-center gap-3">
        <p className="min-w-0 font-extrabold tabular-nums">{used.length} / {mission.finishAt} 클리어</p>
        <p className="min-w-0 flex-1 text-sm">{mission.passAt < mission.finishAt ? `${mission.passAt}개면 통과` : '모두 써야 통과'}</p>
        <button className="icon-btn -mr-2" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="패턴 목록">
          <ChevronDown size={22} className={open ? 'rotate-180' : ''} aria-hidden />
        </button>
      </div>
      <div
        role="progressbar"
        aria-label="클리어한 패턴"
        aria-valuenow={used.length}
        aria-valuemin={0}
        aria-valuemax={mission.finishAt}
        className="mb-2 h-2.5 overflow-hidden rounded-full bg-surface ring-1 ring-inset ring-edge"
      >
        <div className="h-full rounded-full bg-mint transition-all duration-500" style={{ width: `${(used.length / mission.finishAt) * 100}%` }} />
      </div>
      {open && (
        <div className="pb-2 pt-1.5">
          <ul className="flex flex-wrap gap-x-2 gap-y-3">
            {mission.patterns.map((p) => {
              const done = used.includes(p.key);
              return (
                <li key={p.key}>
                  <button
                    onClick={() => { setPicked(picked === p.key ? null : p.key); setShowSample(false); }}
                    aria-pressed={picked === p.key}
                    className={`tall-tap flex min-h-9 items-center gap-1 rounded-full border px-3 text-sm font-bold ${
                      done ? 'border-mint bg-mint text-banana-on' : picked === p.key ? 'border-ink bg-surface' : 'border-edge bg-surface'
                    }`}
                  >
                    {done && <Check size={14} strokeWidth={3} aria-label="성공" />}
                    {p.pattern}
                  </button>
                </li>
              );
            })}
          </ul>
          {hint && (
            <div className="mt-2 text-[0.9375rem] leading-snug">
              <p className="text-sub">{hint.cue}</p>
              <p className="mt-0.5 font-bold">{hint.trigger_ko}</p>
              {showSample ? (
                <p lang="en" className="flex min-h-12 items-center">{hint.sample}</p>
              ) : (
                <button className="link-btn text-sm" onClick={() => setShowSample(true)}>영어 예문 보기</button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function RepeatCounter({ mission, count }: { mission: Mission; count: number }) {
  return (
    <div className="mx-5 flex shrink-0 flex-wrap items-center gap-x-3 rounded-2xl bg-banana-soft px-4 py-2.5">
      <p className="flex-1 leading-snug">
        <b>{mission.patterns[0].pattern}</b> {mission.passAt}번 쓰기
      </p>
      <span className="flex" aria-hidden>
        {Array.from({ length: mission.passAt }, (_, i) => (
          <Star key={i} size={22} className={i < count ? 'fill-banana text-banana-deep' : 'fill-transparent text-banana-deep'} />
        ))}
      </span>
      <span className="font-extrabold tabular-nums" aria-label={`미션 ${mission.passAt}번 중 ${count}번 성공`}>
        {count}/{mission.passAt}
      </span>
    </div>
  );
}

export interface RoleplayResult {
  turns: TutorResponse[];
  used: FeelingKey[];
}

interface Props {
  mission: Mission;
  onProgress: (count: number) => void;
  onFinish: (result: RoleplayResult) => void;
}

export default function Roleplay({ mission, onProgress, onFinish }: Props) {
  const { state, setSettings, addSentence, addCard, noteWeak } = useStore();
  const { apiKey, quiet, slowVoice, autoVoice, handsFree } = state.settings;
  const rate = slowVoice ? SLOW : NORMAL;
  const hasTutor = useHasTutor(apiKey);
  const readAloud = autoVoice && !quiet;
  const [messages, setMessages] = useState<Message[]>([{ kind: 'tutor', line: mission.opening }]);
  const [turns, setTurns] = useState<TutorResponse[]>([]);
  /** 성공할 때마다 하나씩 쌓입니다. distinct 미션이 아니면 같은 패턴이 반복됩니다. */
  const [used, setUsed] = useState<FeelingKey[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  /** 마지막 교정을 읽는 중이면 리포트로 자동으로 넘기지 않습니다. */
  const [reading, setReading] = useState(false);
  const alive = useRef(true);
  const bottom = useRef<HTMLDivElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const passed = used.length >= mission.passAt;
  const complete = used.length >= mission.finishAt;

  useEffect(() => {
    alive.current = true;
    if (readAloud) speak(mission.opening.en, rate);
    return () => { alive.current = false; };
    // 첫 진입 때 한 번만 읽어줍니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (messages.length > 1) bottom.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, [messages, busy]);

  // 마이크나 키보드가 켜져 대화 칸이 줄어도 마지막 질문이 보이게 합니다.
  useEffect(() => {
    const box = log.current;
    if (!box) return;
    let height = box.clientHeight;
    const watch = new ResizeObserver(() => {
      const lost = height - box.clientHeight;
      if (lost > 0) box.scrollTop += lost;
      height = box.clientHeight;
    });
    watch.observe(box);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    if (!complete || busy || reading) return;
    const timer = setTimeout(() => onFinish({ turns, used }), REPORT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [complete, busy, reading, turns, used, onFinish]);

  const matching = (sentence: string) => mission.patterns.filter((p) => usesPattern(sentence, p.match)).map((p) => p.key);
  /** 이번 문장으로 새로 인정되는 패턴 */
  const credit = (keys: FeelingKey[]) =>
    mission.distinct ? keys.filter((k) => !used.includes(k)) : keys.slice(0, 1);

  const send = async (sentence: string) => {
    if (busy || complete) return;
    setBusy(true);
    setText('');
    setMessages((m) => [...m, { kind: 'user', text: sentence }]);
    addSentence();

    const recent = messages
      .flatMap((m) => (m.kind === 'tutor' ? [`Tutor: ${m.line.en}`] : m.kind === 'user' ? [`User: ${m.text}`] : []))
      .slice(-6);
    const said = matching(sentence);
    const remaining = mission.patterns.filter((p) => !mission.distinct || !used.includes(p.key));
    const { response: r, fallbackReason } = await askTutor(
      {
        user_transcript: sentence,
        target_pattern: remaining.map((p) => p.pattern).join(' | '),
        scenario: mission.scenario,
        mission_count: used.length,
        ...(mission.distinct ? { target_pattern_keys: remaining.map((p) => p.key) } : { feeling_key: mission.patterns[0].key }),
      },
      {
        apiKey,
        recent,
        missionGoal: mission.passAt,
        nudge: mission.nudge?.(turns.length, [...used, ...said]),
        // 남은 패턴이 앞에 오도록 해서 힌트 예문이 새 패턴으로 나오게 합니다.
        patterns: [...remaining, ...mission.patterns.filter((p) => !remaining.includes(p))],
        mockReply: (hits) => mission.mockReply(turns.length, [...used, ...hits]),
      },
    );
    if (!alive.current) return;

    // 보스전: 직접 찾은 패턴에 AI가 알려준 패턴(matched_patterns)을 더합니다. 틀렸어도 시도했으면 교정 문장으로 확인합니다.
    const keys = mission.distinct
      ? mission.patterns.map((p) => p.key).filter((k) => said.includes(k) || r.matched_patterns.includes(k) || (r.pattern_used && matching(r.corrected).includes(k)))
      : r.pattern_used ? [mission.patterns[0].key] : [];
    const nextUsed = [...used, ...credit(keys)];
    const line = nextUsed.length >= mission.finishAt ? CLOSING : { en: r.tutor_reply, ko: r.tutor_reply_ko };
    setMessages((m) => [
      ...m,
      ...(fallbackReason ? [{ kind: 'notice', text: fallbackReason } as const] : []),
      { kind: 'feedback', r },
      { kind: 'tutor', line },
    ]);
    setTurns((t) => [...t, r]);
    setUsed(nextUsed);
    onProgress(nextUsed.length);
    if (nextUsed.length > used.length) buzz();
    // 틀렸거나 더 나은 말이 있던 감각, 그리고 끝내 피해 간 레슨 패턴을 약점으로 셉니다.
    const weak = [r.feeling_key, !mission.distinct && keys.length === 0 ? mission.patterns[0].key : undefined];
    noteWeak([...new Set(weak.flatMap((k) => (k && r.error_type !== 'stt_likely' ? [weakKeyOf(k)] : [])))]);
    if (!r.is_correct) {
      const names = mission.patterns.filter((p) => !mission.distinct || keys.includes(p.key)).map((p) => p.pattern);
      const asked = [...messages].reverse().find((m) => m.kind === 'tutor');
      addCard(mission.source, names.join(', ') || '자유 대화', r, asked?.kind === 'tutor' ? asked.line.ko : undefined);
    }
    if (readAloud) speak(line.en, rate);
    setBusy(false);
  };

  return (
    <>
      <h1 className="sr-only">{mission.source} 롤플레잉</h1>
      {mission.distinct ? <PatternBoard mission={mission} used={used} /> : <RepeatCounter mission={mission} count={used.length} />}

      <div
        ref={log}
        className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4"
        role="log"
        aria-label="대화"
        tabIndex={0}
        onPointerDown={() => complete && setReading(true)}
        onWheel={() => complete && setReading(true)}
        onKeyDown={() => complete && setReading(true)}
      >
        <p className="text-center text-sm text-sub">
          {mission.scenario}
          {!hasTutor && <span className="block">체험 모드: 준비된 답변으로 대화해요</span>}
        </p>
        {!quiet && (
          <button
            role="switch"
            aria-checked={autoVoice}
            aria-label="튜터 목소리 자동 재생"
            onClick={() => { if (autoVoice) stopSpeaking(); setSettings({ autoVoice: !autoVoice }); }}
            className="press mx-auto !mt-0 flex min-h-12 items-center gap-1.5 px-3 text-sm font-bold"
          >
            {autoVoice ? <Volume2 size={18} aria-hidden /> : <VolumeX size={18} aria-hidden />}
            튜터 목소리 {autoVoice ? '켜짐' : '꺼짐'}
          </button>
        )}
        {messages.map((m, i) => {
          if (m.kind === 'tutor') return <TutorBubble key={i} line={m.line} />;
          if (m.kind === 'feedback') return <Feedback key={i} r={m.r} />;
          if (m.kind === 'notice') return <p key={i} className="rounded-2xl bg-coral-soft px-4 py-3 text-sm">{m.text}</p>;
          return (
            <p key={i} lang="en" className="ml-auto w-fit max-w-[85%] rounded-3xl rounded-tr-md bg-ink px-4 py-3 text-[1.0625rem] leading-snug text-surface">
              {m.text}
            </p>
          );
        })}
        {busy && (
          <p className="flex w-fit items-center gap-1.5 rounded-3xl rounded-tl-md border border-line bg-surface px-4 py-4">
            <span className="sr-only">튜터가 답하는 중이에요</span>
            {[0, 1, 2].map((i) => (
              <span key={i} className="thinking h-2 w-2 rounded-full bg-sub" style={{ animationDelay: `${i * 150}ms` }} aria-hidden />
            ))}
          </p>
        )}
        <div ref={bottom} />
      </div>

      {passed && !busy && (
        <div className={`${complete ? 'pb-safe ' : ''}flex items-center justify-between bg-banana px-5 py-2 text-banana-on`} role="status">
          <p className="font-extrabold">{complete ? '미션 성공!' : '통과! 남은 패턴도 도전해 보세요'}</p>
          <button className="link-btn shrink-0" onClick={() => onFinish({ turns, used })}>
            리포트 보기
          </button>
        </div>
      )}
      {!complete && <SpeakInput value={text} onChange={setText} onSubmit={send} busy={busy} submitOnSpeechEnd={handsFree} />}
    </>
  );
}
