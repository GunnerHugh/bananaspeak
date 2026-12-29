import { Check, Square, Volume2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { speak, stopSpeaking, useSpeakingText } from '../lib/speech';
import { useStore } from '../store';

export function SpeakButton({ text }: { text: string }) {
  const { state } = useStore();
  const speaking = useSpeakingText() === text;
  return (
    <button
      type="button"
      className="icon-btn border border-edge bg-surface"
      onClick={() => (speaking ? stopSpeaking() : speak(text, state.settings.slowVoice))}
      aria-label={speaking ? '발음 멈추기' : `발음 듣기: ${text}`}
    >
      {speaking ? <Square size={16} className="fill-current" aria-hidden /> : <Volume2 size={20} aria-hidden />}
    </button>
  );
}

interface SwitchRowProps {
  label: string;
  description?: string;
  icon?: ReactNode;
  checked: boolean;
  onChange: (v: boolean) => void;
  className?: string;
}

/** 줄 전체가 눌리는 스위치. 켜짐은 색뿐 아니라 위치와 체크 표시로도 구분됩니다. */
export function SwitchRow({ label, description, icon, checked, onChange, className = '' }: SwitchRowProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`press flex min-h-16 w-full items-center gap-3 py-2 text-left ${className}`}
    >
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block font-bold">{label}</span>
        {description && <span className="block text-sm text-sub">{description}</span>}
      </span>
      <span
        className={`flex h-8 w-14 shrink-0 items-center rounded-full border-2 px-0.5 transition ${
          checked ? 'border-ink bg-banana' : 'border-edge bg-surface'
        }`}
      >
        <span
          className={`grid place-items-center rounded-full transition-all ${
            checked ? 'h-6 w-6 translate-x-6 bg-banana-on text-banana' : 'ml-1 h-4 w-4 bg-edge'
          }`}
        >
          {checked && <Check size={15} strokeWidth={3.5} aria-hidden />}
        </span>
      </span>
    </button>
  );
}
