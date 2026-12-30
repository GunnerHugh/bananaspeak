import { ArrowUp, Keyboard, Mic, Square } from 'lucide-react';
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { warmEar } from '../lib/ear';
import { useSpeaking } from '../lib/speech';
import { useSpeechInput } from '../lib/useSpeech';
import { useStore } from '../store';
import EarOffer from './EarOffer';
import VoiceWave, { type VoiceState } from './VoiceWave';

/** 튜터 목소리의 끝자락이 마이크에 들어가지 않게 두는 틈 */
const AUTO_DELAY_MS = 350;

interface Props {
  value: string;
  onChange: (text: string) => void;
  onSubmit: (text: string) => void;
  /** 말하기가 끝나자마자 바로 제출. 아니면 보내기 전에 고칠 수 있습니다. */
  submitOnSpeechEnd?: boolean;
  /** 튜터가 답을 준비하는 중 */
  busy?: boolean;
  /** 결과를 보는 동안 숨기되, 버튼 한 번으로 바로 다시 말할 수 있게 남겨 둡니다. */
  hidden?: boolean;
  /** 소리만 듣기: 인식된 영어 글자를 보여 주지 않습니다. */
  blind?: boolean;
}
export interface SpeakInputHandle {
  /** 인식된 문장을 글자로 고치기 */
  edit(): void;
  /** 지우고 처음부터 다시 말하기 */
  retry(): void;
}

const SpeakInput = forwardRef<SpeakInputHandle, Props>(function SpeakInput(
  { value, onChange, onSubmit, submitOnSpeechEnd, busy = false, hidden = false, blind = false }, ref,
) {
  const { quiet, handsFree, autoMic } = useStore().state.settings;
  const [typing, setTyping] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const mic = useSpeechInput({ onText: onChange, onDone: submitOnSpeechEnd ? onSubmit : undefined, handsFree });
  const tutorSpeaking = useSpeaking() !== null;
  const showMic = !quiet && mic.supported;
  const active = mic.phase !== 'idle';
  const showField = !showMic || typing || mic.error !== '' || (!blind && (value !== '' || active));
  const canSubmit = value.trim() !== '' && !busy && !active;
  const submit = () => canSubmit && onSubmit(value.trim());

  const { autoStart, cancel } = mic;
  const auto = autoMic && mic.canAuto && showMic && !typing;
  /** 말할 차례. 이 값이 참으로 바뀔 때마다 마이크를 한 번 켭니다. */
  const myTurn = auto && !hidden && !busy && !tutorSpeaking && value === '';
  useEffect(() => {
    if (!myTurn) return;
    const timer = setTimeout(() => {
      if (document.activeElement !== field.current) autoStart();
    }, AUTO_DELAY_MS);
    return () => clearTimeout(timer);
  }, [myTurn, autoStart]);
  // 튜터가 말하거나 '모르겠어요'로 답을 열면 듣기를 멈춥니다. 그 소리를 내 말로 받아 적지 않도록 합니다.
  useEffect(() => { if (hidden || tutorSpeaking) cancel(); }, [hidden, tutorSpeaking, cancel]);
  useEffect(() => {
    if (!auto) return;
    const warm = (e: MouseEvent) => {
      if (!(e.target instanceof HTMLElement && e.target.matches('input, textarea')) && !document.activeElement?.matches('input, textarea')) warmEar();
    };
    document.addEventListener('click', warm, true);
    return () => document.removeEventListener('click', warm, true);
  }, [auto]);

  // 아이폰은 누른 순간에만 키보드와 마이크를 열어 주므로, 화면을 바로 바꾼 뒤 이어서 실행합니다.
  const type = (text: string) => {
    flushSync(() => { mic.cancel(); onChange(text); setTyping(true); });
    field.current?.focus();
  };
  useImperativeHandle(ref, () => ({
    edit: () => type(value),
    retry: () => {
      if (!showMic) return type('');
      flushSync(() => { onChange(''); setTyping(false); });
      mic.start();
    },
  }));

  const voice: VoiceState =
    mic.phase === 'starting' || mic.phase === 'listening' ? mic.phase : busy || mic.phase === 'finishing' ? 'analyzing' : tutorSpeaking ? 'speaking' : 'idle';
  const idle = !showMic ? '' : canSubmit ? '맞으면 보내기를 눌러요' : handsFree ? '누르고 말해요. 멈추면 자동으로 끝나요' : '누르고 말해요. 다 말하면 다시 눌러요';

  if (hidden) return null;
  return (
    <div className="pb-safe border-t border-line bg-surface px-5 pt-2">
      {(showMic || voice !== 'idle') && <VoiceWave state={voice} idle={idle} />}
      {showField && (
        <div className="mt-1 flex items-end gap-2 rounded-2xl border border-edge p-1.5 focus-within:border-ink">
          <textarea
            ref={field}
            lang="en"
            rows={Math.min(3, Math.max(1, Math.ceil(value.length / 34)))}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                submit();
              }
            }}
            autoFocus={quiet || typing}
            readOnly={active}
            onPointerDown={() => { if (active) type(value); }}
            autoCapitalize="sentences"
            autoCorrect="off"
            spellCheck={false}
            placeholder={active ? '' : '영어로 입력하세요'}
            aria-label="내 영어 문장"
            className="min-h-12 min-w-0 flex-1 resize-none [field-sizing:content] bg-transparent px-2.5 py-2.5 text-base outline-none"
          />
          <button
            type="button"
            onClick={submit}
            disabled={!canSubmit}
            aria-label="보내기"
            className="grid h-12 w-12 press shrink-0 place-items-center rounded-xl bg-banana text-banana-on disabled:bg-ground disabled:text-sub"
          >
            <ArrowUp size={22} strokeWidth={2.6} aria-hidden />
          </button>
        </div>
      )}

      {showMic && (
        <div className="mic-row grid grid-cols-[1fr_auto_1fr] items-center pb-2 pt-3">
          <button
            type="button"
            className="icon-btn justify-self-center text-sub"
            onClick={() => (typing ? setTyping(false) : type(value))}
            aria-pressed={typing}
            aria-label="타이핑으로 입력"
          >
            <Keyboard size={24} aria-hidden />
          </button>
          <button
            type="button"
            onClick={active ? mic.stop : mic.start}
            disabled={busy}
            aria-label={active ? '말하기 끝내기' : '눌러서 말하기'}
            className={`grid press h-[min(4.5rem,96px)] w-[min(4.5rem,96px)] place-items-center rounded-full disabled:opacity-[.38] ${
              mic.phase === 'listening' ? 'listening bg-mint text-banana-on' : active ? 'bg-ground text-ink' : 'bg-banana text-banana-on'
            }`}
          >
            {active ? <Square size={26} className="fill-current" aria-hidden /> : <Mic size={32} aria-hidden />}
          </button>
        </div>
      )}
      <p role="status" className="min-h-3 pb-2 text-center text-sm text-coral">
        {mic.error || (!quiet && !mic.supported ? '이 브라우저는 음성 인식을 지원하지 않아 타이핑으로 진행해요.' : '')}
      </p>
      {mic.error && mic.report && !active && <p className="pb-2 text-center text-xs text-sub">점검: {mic.report}</p>}
      {!quiet && !active && <EarOffer failed={mic.error !== '' || !mic.supported} />}
    </div>
  );
});
export default SpeakInput;
