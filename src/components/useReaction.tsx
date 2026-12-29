import { useCallback, useState } from 'react';
import { voiceStartedAt } from '../lib/useSpeech';

/** 음성 인식이 첫 글자를 돌려주기까지 걸리는 대략의 시간. 반응 시간에서 뺍니다. */
const STT_LAG_MS = 700;
export const secondsText = (ms: number) => `약 ${(ms / 1000).toFixed(1)}초`;

/** 상황을 본 순간부터 첫 단어가 들리기까지의 시간 */
export function useReaction(seconds: number, typing: boolean) {
  const [startedAt, setStartedAt] = useState(0);
  const [took, setTook] = useState<number | null>(null);
  const start = useCallback(() => { setStartedAt(Date.now()); setTook(null); }, []);
  const reset = useCallback(() => { setStartedAt(0); setTook(null); }, []);
  const heard = (text: string) => {
    if (!startedAt || !text) return;
    const began = typing ? Date.now() : (voiceStartedAt() ?? Date.now() - STT_LAG_MS);
    setTook((t) => t ?? Math.max(100, began - startedAt));
  };
  const bar = (
    <div className="mt-3 h-2 overflow-hidden rounded-full bg-ground ring-1 ring-inset ring-edge" aria-hidden>
      {took === null && <div key={startedAt} className="countdown h-full rounded-full bg-banana" style={{ animationDuration: `${seconds}s` }} />}
    </div>
  );
  return { started: startedAt > 0, took, fast: took !== null && took <= seconds * 1000, start, reset, heard, bar };
}
