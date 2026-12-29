/** 확실성 신호등과 get ↔ be 카드의 문장 */
export const LIGHTS = [
  { label: '스케줄', form: '현재', rate: '100%', en: 'The train leaves at six.', ko: '기차는 6시에 떠나.', why: '표에 적힌 일. 내 마음과 상관없이 그 시간에 일어나요.' },
  { label: '확정 준비', form: 'ing', rate: '90%', en: "I'm leaving at six.", ko: '나 6시에 떠나.', why: '표도 끊고 짐도 쌌어요. 이미 움직이기 시작한 느낌이에요.' },
  { label: '계획 의도', form: 'gonna', rate: '60%', en: "I'm gonna leave at six.", ko: '나 6시에 떠날 거야.', why: '마음은 먹었지만 아직 바뀔 수 있어요.' },
  { label: '즉흥 의지', form: 'will', rate: '방금', en: "Okay, I'll leave now.", ko: '알았어, 지금 갈게.', why: '말하는 이 순간 막 정했어요. 준비된 건 없어요.' },
];

export const PAIRS = [
  { ko: '화', change: ['I got angry.', '나 화났어. (그 순간)'], state: ['I am angry.', '나 화나 있어.'] },
  { ko: '결혼', change: ['I got married in May.', '나 5월에 결혼했어.'], state: ['I am married.', '나 결혼한 사람이야.'] },
  { ko: '기상', change: ['I got up at six.', '나 6시에 일어났어.'], state: ['I am up.', '나 깨어 있어.'] },
  { ko: '준비', change: ["I'm getting ready.", '나 준비하는 중이야.'], state: ["I'm ready.", '나 준비됐어.'] },
  { ko: '도착', change: ["We're getting there.", '우리 가까워지고 있어.'], state: ["We're there.", '우리 도착해 있어.'] },
];
