import { ear, useEar } from '../lib/ear';
import { EAR_SIZE, EarProgress } from './EarOffer';
import { SwitchRow } from './ui';

/** 앱에 든 음성 인식을 켜고 끕니다. */
export default function EarSetting() {
  const { kind, percent } = useEar();
  if (!ear.available) return null;
  if (kind === 'loading') return <div className="py-3"><EarProgress percent={percent} /></div>;
  const on = kind === 'ready' || kind === 'waking';
  return (
    <SwitchRow
      label="앱에 든 음성 인식 쓰기"
      description={kind === 'failed' ? '다 받지 못했어요. 다시 켜 보세요' : on ? '목소리가 기기 밖으로 나가지 않아요. 말한 뒤 2분까지는 마이크 표시가 켜져 있을 수 있어요. 끄면 받은 파일을 지워요' : `아이폰에서 마이크가 자꾸 안 들으면 켜세요. ${EAR_SIZE}를 한 번 받아요`}
      checked={on}
      onChange={(v) => (v ? ear.install() : void ear.remove())}
    />
  );
}
