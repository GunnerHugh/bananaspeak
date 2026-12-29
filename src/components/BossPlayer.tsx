import { useCallback, useEffect, useMemo, useState } from 'react';
import { reviewMission } from '../data/reviews';
import { stopSpeaking } from '../lib/speech';
import { useStore } from '../store';
import type { Review } from '../types';
import { useFeedback } from './Feedback';
import PlayerHeader from './PlayerHeader';
import Report from './Report';
import Roleplay, { type RoleplayResult } from './Roleplay';

export default function BossPlayer({ review, onClose }: { review: Review; onClose: () => void }) {
  const { passReview, noteWeak } = useStore();
  const { confirm } = useFeedback();
  const mission = useMemo(() => reviewMission(review), [review]);
  const [count, setCount] = useState(0);
  const [result, setResult] = useState<RoleplayResult | null>(null);

  useEffect(() => stopSpeaking, [result]);

  // 통과 기준을 넘는 순간 저장해서, 계속 도전하다 나가도 기록이 남습니다.
  const passed = count >= mission.passAt;
  useEffect(() => {
    if (passed) passReview(review.id);
  }, [passed, passReview, review.id]);

  const progress = useCallback((n: number) => setCount(n), []);
  const missing = result ? mission.patterns.filter((p) => !result.used.includes(p.key)) : [];

  const finish = useCallback((r: RoleplayResult) => {
    noteWeak(mission.patterns.filter((p) => !r.used.includes(p.key)).map((p) => p.key));
    setResult(r);
  }, [mission, noteWeak]);

  const close = async () => {
    const ok =
      result ||
      passed ||
      (await confirm({ title: '보스전을 그만할까요?', body: '다음에 이 보스전을 처음부터 다시 시작해요. 오답노트와 불꽃은 그대로 남아요.', action: '나가기' }));
    if (ok) onClose();
  };

  return (
    <main className="pt-safe flex min-h-0 flex-1 flex-col">
      <PlayerHeader label={result ? '리포트' : '보스전'} done={result ? mission.finishAt : count} total={mission.finishAt} onClose={close} />
      {result ? (
        <Report
          eyebrow="보스전 통과"
          title={`패턴 ${mission.finishAt}개 중 ${result.used.length}개 성공`}
          summary={`대화 ${result.turns.length}문장으로 해냈어요.`}
          turns={result.turns}
          missing={missing}
          onClose={onClose}
        />
      ) : (
        <Roleplay mission={mission} onProgress={progress} onFinish={finish} />
      )}
    </main>
  );
}
