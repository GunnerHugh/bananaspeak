import { useCallback, useEffect, useMemo, useState } from 'react';
import { lessonMission } from '../data/lessons';
import { useWarmMic } from './useWarmMic';
import { stopSpeaking } from '../lib/speech';
import { useStore } from '../store';
import type { Lesson, TutorResponse } from '../types';
import BriefingStep from './BriefingStep';
import DrillStep from './DrillStep';
import { useFeedback } from './Feedback';
import PlayerHeader from './PlayerHeader';
import Report from './Report';
import Training from './Training';
import Roleplay, { type RoleplayResult } from './Roleplay';

type Step = 'briefing' | 'drill' | 'roleplay' | 'report';
const STEP_LABEL: Record<Step, string> = { briefing: '원리 브리핑', drill: '스피킹 드릴', roleplay: 'AI 롤플레잉', report: '리포트' };

export default function LessonPlayer({ lesson, onClose }: { lesson: Lesson; onClose: () => void }) {
  const { state, completeLesson, setResume } = useStore();
  const { confirm } = useFeedback();
  const warm = useWarmMic();
  const mission = useMemo(() => lessonMission(lesson), [lesson]);
  // 하다가 나간 레슨은 그 자리에서 이어 합니다.
  const [from] = useState(() => (state.resume?.day === lesson.day && !state.completedDays.includes(lesson.day) ? state.resume : null));
  const [step, setStep] = useState<Step>(from?.step ?? 'briefing');
  const [drill, setDrill] = useState(Math.min(from?.drill ?? 0, lesson.drills.length - 1));
  const [count, setCount] = useState(0);
  /** 브리핑에서 연 워밍업이나 짝 훈련. 끝나면 레슨으로 돌아옵니다. */
  const [train, setTrain] = useState<string | null>(null);
  const [turns, setTurns] = useState<TutorResponse[]>([]);

  useEffect(() => stopSpeaking, [step]);
  useEffect(() => {
    if (step === 'drill' || step === 'roleplay') setResume({ day: lesson.day, step, drill });
  }, [step, drill, lesson.day, setResume]);

  const finish = useCallback(
    (result: RoleplayResult) => {
      setTurns(result.turns);
      completeLesson(lesson);
      setStep('report');
    },
    [completeLesson, lesson],
  );

  const drills = lesson.drills.length;
  const total = 1 + drills + mission.finishAt;
  const done = { briefing: 0, drill: 1 + drill, roleplay: 1 + drills + count, report: total }[step];

  const close = async () => {
    const midway = step === 'roleplay' && count > 0;
    const ok =
      !midway ||
      (await confirm({ title: '롤플레잉을 그만할까요?', body: '드릴은 끝낸 걸로 남고, 다음엔 롤플레잉을 처음부터 해요.', action: '나가기' }));
    if (ok) onClose();
  };

  if (train) return <Training id={train} onClose={() => setTrain(null)} backLabel="레슨으로" />;
  return (
    <main className="pt-safe flex min-h-0 flex-1 flex-col">
      <PlayerHeader label={STEP_LABEL[step]} done={done} total={total} onClose={close} />
      {step === 'briefing' && <BriefingStep lesson={lesson} onNext={() => { warm(); setStep('drill'); }} onTrain={(id) => { if (id === 'warmup') warm(); setTrain(id); }} />}
      {step === 'drill' && (
        <DrillStep
          key={drill}
          drill={lesson.drills[drill]}
          feelingKey={lesson.feelingKey}
          index={drill}
          total={drills}
          nextLabel={drill + 1 < drills ? '다음 문장' : '롤플레잉 시작'}
          onNext={() => (drill + 1 < drills ? setDrill(drill + 1) : setStep('roleplay'))}
        />
      )}
      {step === 'roleplay' && <Roleplay mission={mission} onProgress={setCount} onFinish={finish} />}
      {step === 'report' && (
        <Report
          eyebrow={`Day ${lesson.day} 완료`}
          title={lesson.target_pattern}
          summary={`이제 입에 붙기 시작했어요. 드릴 ${drills}문장과 대화 ${turns.length}문장을 말했어요.`}
          turns={turns}
          onClose={onClose}
        />
      )}
    </main>
  );
}
