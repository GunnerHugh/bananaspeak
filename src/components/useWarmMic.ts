import { warmEar } from '../lib/ear';
import { useStore } from '../store';

/** 말하기 화면을 여는 버튼에서 부릅니다. 누른 순간에 마이크를 열어 두어 저절로 켜질 수 있게 합니다. */
export function useWarmMic() {
  const { quiet, autoMic } = useStore().state.settings;
  return () => { if (autoMic && !quiet) warmEar(); };
}
