export type VoiceState = 'idle' | 'starting' | 'listening' | 'analyzing' | 'speaking';

const LABEL: Record<VoiceState, string> = {
  idle: '', starting: '마이크 켜는 중', listening: '듣고 있어요', analyzing: '분석하는 중', speaking: '튜터가 말하는 중',
};
const HEIGHTS = [0.45, 0.8, 0.55, 1, 0.7, 0.9, 0.5];

/** 지금 듣는지, 분석하는지, 말하는지 알려 주는 파형. 실제 소리 크기가 아니라 상태를 나타냅니다. */
export default function VoiceWave({ state, idle = '' }: { state: VoiceState; idle?: string }) {
  if (state === 'idle') return <p className="flex min-h-8 items-center justify-center text-sm text-sub">{idle}</p>;
  return (
    <p className={`wave wave-${state} flex min-h-8 items-center justify-center gap-2.5 text-sm font-bold`}>
      <span className="flex h-6 items-center gap-[3px]" aria-hidden>
        {HEIGHTS.map((h, i) => (
          <span key={i} className="w-1 rounded-full bg-current" style={{ height: `${h * 100}%`, animationDelay: `${i * 90}ms` }} />
        ))}
      </span>
      {LABEL[state]}
    </p>
  );
}
