import { Download } from 'lucide-react';
import { ear, useEar } from '../lib/ear';

export const EAR_SIZE = '약 60MB';

export function EarProgress({ percent }: { percent: number }) {
  return (
    <div className="py-1">
      <p className="text-sm font-bold">음성 인식 받는 중 {percent}%</p>
      <div role="progressbar" aria-label="음성 인식 내려받기" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-ground ring-1 ring-inset ring-edge">
        <div className="h-full rounded-full bg-mint transition-all" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

/** 브라우저의 음성 인식이 말을 못 들을 때, 앱에 든 인식기를 권합니다. */
export default function EarOffer({ failed }: { failed: boolean }) {
  const { kind, percent } = useEar();
  if (!ear.suggested || kind === 'ready' || kind === 'waking') return null;
  if (kind === 'loading') return <div className="mb-3"><EarProgress percent={percent} /></div>;
  if (!failed) return null;
  return (
    <div className="mb-3 rounded-2xl bg-banana-soft p-3 text-left">
      <p className="text-sm leading-relaxed">
        {kind === 'failed' ? '다 받지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.' : '아이폰에서는 두 번째 말하기부터 마이크가 먹통이 될 수 있어요. 앱에 든 음성 인식을 받으면 이 문제가 없어요.'}
      </p>
      <button type="button" className="btn-main mt-2 w-full" onClick={() => ear.install()}>
        <Download size={18} className="shrink-0" aria-hidden /> 음성 인식 받기 ({EAR_SIZE}, 한 번만)
      </button>
    </div>
  );
}
