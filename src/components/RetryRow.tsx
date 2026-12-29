import { Check, Mic, RotateCcw, Square } from 'lucide-react';
import { useState } from 'react';
import { closest, diffWords, REPEAT_PASS } from '../lib/diff';
import { buzz } from '../lib/speech';
import { useSpeechInput } from '../lib/useSpeech';
import { useStore } from '../store';
import { SpeedButtons } from './ui';
import VoiceWave from './VoiceWave';
import { DrillDiff } from './WordDiff';

/** 이번에 앱을 켠 동안 따라 말한 문장. 대화에서 했으면 리포트에서도 완료로 보입니다. */
const repeated = new Set<string>();

/** 교정 문장을 듣고, 한 번 소리 내어 말해서 통과하기 */
export default function RetryRow({ text, accept = [] }: { text: string; accept?: string[] }) {
  const { state, addSentence } = useStore();
  const { quiet, handsFree } = state.settings;
  const [done, setDone] = useState(() => repeated.has(text));
  const [said, setSaid] = useState('');
  const [missed, setMissed] = useState(false);
  const [typing, setTyping] = useState(false);

  const check = (sentence: string) => {
    if (!sentence.trim()) return;
    setSaid(sentence);
    const passed = diffWords(sentence, closest(sentence, [text, ...accept])).score >= REPEAT_PASS;
    setMissed(!passed);
    if (!passed) return;
    if (!done) addSentence();
    repeated.add(text);
    setDone(true);
    setTyping(false);
    buzz();
  };
  const mic = useSpeechInput({ onText: setSaid, onDone: check, handsFree });
  const active = mic.phase !== 'idle';
  const byVoice = !quiet && mic.supported;
  const start = () => {
    setSaid('');
    setMissed(false);
    if (byVoice) mic.start();
    else setTyping(true);
  };

  return (
    <div className="mt-2">
      <div className="flex flex-wrap items-center gap-2">
        <SpeedButtons text={text} />
        <button
          type="button"
          onClick={active ? mic.stop : start}
          className={`btn flex-1 whitespace-nowrap px-3 ${active ? 'bg-ink text-surface' : done ? 'border border-edge bg-surface' : 'bg-banana text-banana-on'}`}
        >
          {active ? <Square size={16} className="fill-current" aria-hidden /> : missed || done ? <RotateCcw size={18} aria-hidden /> : <Mic size={18} aria-hidden />}
          {active ? '말하기 끝' : missed || done ? '다시 말하기' : '따라 말하기'}
        </button>
      </div>
      {(typing || mic.error) && !active && (
        <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); check(said); }}>
          <input
            lang="en"
            autoFocus={typing}
            value={said}
            onChange={(e) => { setSaid(e.target.value); setMissed(false); }}
            placeholder="따라 써보세요"
            aria-label="따라 말할 문장"
            autoCorrect="off"
            spellCheck={false}
            className="h-12 min-w-0 flex-1 rounded-2xl border border-edge bg-surface px-3 text-base"
          />
          <button className="btn-line">확인</button>
        </form>
      )}
      <div role="status">
        {active && (
          <div className="mt-2">
            <VoiceWave state={mic.phase === 'starting' ? 'starting' : mic.phase === 'finishing' ? 'analyzing' : 'listening'} />
            {said && <p lang="en" className="text-center">{said}</p>}
          </div>
        )}
        {!active && mic.error && <p className="mt-2 text-sm text-coral">{mic.error}</p>}
        {!active && missed && (
          <div className="mt-3">
            <p className="mb-1 text-sm font-bold">조금만 더! 표시된 말을 챙겨보세요.</p>
            <DrillDiff said={said} target={text} />
          </div>
        )}
        {!active && done && !missed && (
          <p className="mt-2 flex items-center gap-1.5 font-bold text-leaf">
            <span className="grid h-5 w-5 place-items-center rounded-full bg-mint text-banana-on"><Check size={14} strokeWidth={3.5} aria-hidden /></span>
            따라 말하기 완료
          </p>
        )}
      </div>
    </div>
  );
}
