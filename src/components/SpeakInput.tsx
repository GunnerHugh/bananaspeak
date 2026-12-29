import { ArrowUp, Keyboard, Mic, Square } from 'lucide-react';
import { useState } from 'react';
import { useSpeechInput } from '../lib/speech';
import { useStore } from '../store';

interface Props {
  value: string;
  onChange: (text: string) => void;
  onSubmit: (text: string) => void;
  /** 말하기가 끝나자마자 바로 제출 (드릴용). 아니면 수정할 시간을 줍니다. */
  submitOnSpeechEnd?: boolean;
  disabled?: boolean;
}

export default function SpeakInput({ value, onChange, onSubmit, submitOnSpeechEnd, disabled }: Props) {
  const { quiet } = useStore().state.settings;
  const [typing, setTyping] = useState(false);
  const mic = useSpeechInput(onChange, submitOnSpeechEnd ? onSubmit : undefined);
  const showMic = !quiet && mic.supported;
  const active = mic.phase !== 'idle';
  const showField = !showMic || typing || value !== '' || active || mic.error !== '';
  const canSubmit = value.trim() !== '' && !disabled && !active;
  const hint =
    mic.phase === 'starting' ? '마이크 켜는 중' : active ? '다 말하면 눌러요' : canSubmit && !submitOnSpeechEnd ? '맞으면 보내기' : '누르고 말해요';
  const submit = () => canSubmit && onSubmit(value.trim());

  return (
    <div className="pb-safe border-t border-line bg-surface px-5 pt-3">
      {showField && (
        <div className="flex items-end gap-2 rounded-2xl border border-edge p-1.5 focus-within:border-ink">
          <textarea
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
            autoCapitalize="sentences"
            autoCorrect="off"
            spellCheck={false}
            placeholder={mic.phase === 'listening' ? '듣고 있어요...' : active ? '잠시만요...' : '영어로 입력하세요'}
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
        <div className="grid grid-cols-[1fr_auto_1fr] items-center py-3">
          <button
            type="button"
            className="icon-btn justify-self-center text-sub"
            onClick={() => setTyping(!typing)}
            aria-pressed={typing}
            aria-label="타이핑으로 입력"
          >
            <Keyboard size={24} aria-hidden />
          </button>
          <button
            type="button"
            onClick={active ? mic.stop : mic.start}
            disabled={disabled}
            aria-label={active ? '말하기 끝내기' : '눌러서 말하기'}
            className={`grid press h-[min(4.5rem,96px)] w-[min(4.5rem,96px)] place-items-center rounded-full disabled:opacity-[.38] ${
              mic.phase === 'listening' ? 'listening bg-coral text-surface' : active ? 'bg-ground text-ink' : 'bg-banana text-banana-on'
            }`}
          >
            {active ? <Square size={26} className="fill-current" aria-hidden /> : <Mic size={32} aria-hidden />}
          </button>
          <span className="justify-self-center text-center text-sm text-sub" aria-hidden>
            {hint}
          </span>
        </div>
      )}
      <p role="status" className="min-h-3 pb-2 text-center text-sm text-coral">
        {mic.error || (!quiet && !mic.supported ? '이 브라우저는 음성 인식을 지원하지 않아 타이핑으로 진행해요.' : '')}
      </p>
    </div>
  );
}
