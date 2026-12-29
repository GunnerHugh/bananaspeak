import type { FeelingEntry, FeelingKey, PhaseId } from '../types';

/** AI 튜터와 UI 마이크로카피에서 절대 쓰지 않을 교과서 문법 금지어 */
export const FORBIDDEN_GRAMMAR_JARGON = [
  '현재완료',
  '과거분사',
  '가정법',
  '종속접속사',
  '동명사',
  '수동태',
  '관계대명사',
  '관계부사',
  '분사구문',
  'to부정사',
] as const;

export const FEELING_MAP: Record<FeelingKey, FeelingEntry> = {
  have_pp: {
    key: 'have_pp',
    pattern: 'have + PP',
    cueBadge: '완료 상태 보유',
    coreFeeling: '이미 끝난 상태를 지금 손에 쥐고 있는 느낌',
    metaphor: '계산 끝난 영수증을 지갑에 넣고 다니는 느낌',
    soundRule: "I have는 '아이브'처럼 힘 빼고 0.2초 만에 흘려보내세요.",
  },
  pp_tag: {
    key: 'pp_tag',
    pattern: 'PP (상태 딱지)',
    cueBadge: '완료 딱지',
    coreFeeling: '행동을 당했거나 이미 끝난 결과에 붙는 상태 딱지',
    metaphor: '조리가 끝난 음식 위에 딱 붙어 있는 ‘완료’ 스티커',
    soundRule: '끝소리 -ed는 강하게 터뜨리지 말고 다음 단어와 자연스럽게 이어주세요.',
  },
  would_have: {
    key: 'would_have',
    pattern: 'would have + PP',
    cueBadge: '상상 채널 ON',
    coreFeeling: '현실에서 한 발 물러난 머릿속 ‘상상 채널’에서 벌어진 일',
    metaphor: '현실 채널을 잠깐 끄고 ‘만약’ 평행우주를 리플레이하는 느낌',
    soundRule: "would have는 '우드브(would've)' 한 덩어리로 짧게 툭 넘기세요.",
  },
  feel_like: {
    key: 'feel_like',
    pattern: 'I feel like ~ing',
    cueBadge: '기분 쏠림',
    coreFeeling: '이성적 계획보다 지금 기분과 몸이 자연스럽게 끌리는 느낌',
    metaphor: '퇴근길 떡볶이 냄새에 나도 모르게 발걸음이 쏠리는 감각',
    soundRule: "feel like는 '필 라이크'로 가볍게 굴리고 뒤 단어에 힘을 주세요.",
  },
  used_to: {
    key: 'used_to',
    pattern: 'used to',
    cueBadge: '끊긴 옛날',
    coreFeeling: '예전엔 당연한 일상이었지만 지금은 딱 끊긴 과거',
    metaphor: '빛바랜 폴라로이드 사진을 보며 ‘옛날엔 그랬지’ 하는 기분',
    soundRule: "used to는 d 소리를 빼고 '유스투'로 빠르게 붙여 말하세요.",
  },
  supposed_to: {
    key: 'supposed_to',
    pattern: "I'm supposed to",
    cueBadge: '대본·약속 룰',
    coreFeeling: '내 의지가 아니라 룰·약속·일정상 원래 하기로 되어 있는 느낌',
    metaphor: '손등에 적어 둔 오늘의 대본과 일정 메모를 가리키는 기분',
    soundRule: "supposed to는 '서포스투'처럼 d를 삼키고 한 호흡에 이어주세요.",
  },
  not_like: {
    key: 'not_like',
    pattern: "It's not like",
    cueBadge: '가볍게 선 긋기',
    coreFeeling: '상대의 과한 걱정이나 오해를 툭 받아치며 쿨하게 선을 긋는 느낌',
    metaphor: '손을 가볍게 내저으며 ‘에이, 그 정도 그림은 아니지’ 하는 표정',
    soundRule: "It's not like를 한 숨에 빠르게 치고 잠깐 호흡을 끊어주세요.",
  },
  if_i_were_you: {
    key: 'if_i_were_you',
    pattern: "If I were you, I'd",
    cueBadge: '조수석 조언',
    coreFeeling: '직접 지시하지 않고 상상으로 한 발 비켜서 부드럽게 건네는 조언',
    metaphor: '운전대를 뺏지 않고 조수석에서 슬쩍 팁을 건네는 느낌',
    soundRule: "I'd는 '아이드'로 짧게 끊고 뒤 동사를 또렷하게 던지세요.",
  },
};

export interface PhaseMeta {
  id: PhaseId;
  rankBadge: string;
  title: string;
  subtitle: string;
  badgeColor: string;
}

export const PHASE_META: Record<PhaseId, PhaseMeta> = {
  phase1: {
    id: 'phase1',
    rankBadge: '훈련병 · 뼈대',
    title: 'Phase 1. 뼈대 감각',
    subtitle: '번역 없이 느낌으로 첫 단추 떼기',
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  phase2: {
    id: 'phase2',
    rankBadge: '일병·상병 · 확장',
    title: 'Phase 2. 확장 감각',
    subtitle: '상상·과거·약속의 거리감 입히기',
    badgeColor: 'bg-sky-100 text-sky-800 border-sky-200',
  },
  phase3: {
    id: 'phase3',
    rankBadge: '병장 · 실전 투입',
    title: 'Phase 3. 실전 체화',
    subtitle: '원어민 호흡으로 압축해 툭 내뱉기',
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
};

export function getFeelingByKey(key?: FeelingKey): FeelingEntry {
  return (key && FEELING_MAP[key]) || FEELING_MAP.have_pp;
}
