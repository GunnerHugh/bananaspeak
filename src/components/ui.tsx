import { Check, Square, Volume2 } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { NORMAL, SLOW, preload, speak, stopSpeaking, useSpeaking } from '../lib/speech';
import { useStore } from '../store';

export function SpeakButton({ text, label }: { text: string; label?: string }) {
  const { state } = useStore();
  const speaking = useSpeaking()?.text === text;
  useEffect(() => preload(text), [text]);
  return (
    <button
      type="button"
      className="icon-btn border border-edge bg-surface"
      onClick={() => (speaking ? stopSpeaking() : speak(text, state.settings.slowVoice ? SLOW : NORMAL))}
      aria-label={speaking ? '발음 멈추기' : `발음 듣기: ${label ?? text}`}
    >
      {speaking ? <Square size={16} className="fill-current" aria-hidden /> : <Volume2 size={20} aria-hidden />}
    </button>
  );
}

/** 보통 속도와 느린 속도로 듣기 */
export function SpeedButtons({ text, label }: { text: string; /** 글자를 숨길 때 읽어 줄 이름 */ label?: string }) {
  const now = useSpeaking();
  useEffect(() => preload(text), [text]);
  return (
    <>
      {[NORMAL, SLOW].map((rate) => {
        const playing = now?.text === text && now.rate === rate;
        return (
          <button
            key={rate}
            type="button"
            className="btn-line px-3 tabular-nums"
            onClick={() => (playing ? stopSpeaking() : speak(text, rate))}
            aria-label={playing ? '발음 멈추기' : `${rate === SLOW ? '느리게' : '보통 속도로'} 듣기: ${label ?? text}`}
          >
            {playing ? <Square size={14} className="fill-current" aria-hidden /> : <Volume2 size={18} aria-hidden />} {rate.toFixed(1)}x
          </button>
        );
      })}
    </>
  );
}

export function GoalBar({ count, goal }: { count: number; goal: number }) {
  const reached = count >= goal;
  return (
    <div className="flex min-h-14 items-center gap-3 py-2">
      <span className="font-bold">오늘</span>
      <div
        role="progressbar"
        aria-label="오늘 말한 문장"
        aria-valuenow={Math.min(count, goal)}
        aria-valuemin={0}
        aria-valuemax={goal}
        className="h-3 flex-1 overflow-hidden rounded-full bg-ground ring-1 ring-inset ring-edge"
      >
        <div className={`h-full rounded-full transition-all duration-500 ${reached ? 'bg-mint' : 'bg-banana'}`} style={{ width: `${Math.min(100, (count / goal) * 100)}%` }} />
      </div>
      <span className="flex items-center gap-1 font-bold tabular-nums">
        {reached && <Check size={16} strokeWidth={3} className="text-leaf" aria-hidden />}
        {count} / {goal} 문장
      </span>
    </div>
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
