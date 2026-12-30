import type { PictureIcon } from './components/Picture';

export type PhaseId = 'phase1' | 'phase2' | 'phase3';

export type DrillLevel = 'core' | 'expand' | 'natural';

/** 레슨마다 하나씩 있는 감각. 순서는 Day 1~32와 같습니다. */
export type FeelingKey =
  | 'one_verb' | 'do_helper' | 'be_state' | 'state_now' | 'direct_touch' | 'give_two' | 'to_or_now' | 'have_own' | 'five_verbs' | 'have_get_take'
  | 'long_chunks' | 'same_stuff' | 'a_to_the' | 'in_on_at' | 'put_take_get' | 'had_pp' | 'would_imagine'
  | 'would_have' | 'daily_moves' | 'two_second' | 'front_fast' | 'rhythm'
  | 'certainty' | 'get_be' | 'have_been' | 'how_ask' | 'lips_loose'
  | 'lens_zoom' | 'done_noun' | 'get_in_out' | 'road_talk' | 'hair_safe';

export interface FeelingEntry {
  key: FeelingKey;
  pattern: string;
  cueBadge: string;
  /** 한 줄 감각 정의 (문법 용어 0%) */
  coreFeeling: string;
  /** 1초 만에 그려지는 비유 */
  metaphor: string;
  /** 대표 연음/축약 소리 팁 */
  soundRule: string;
  /** 참고한 원본 강의 */
  url: string;
}

export interface Line {
  en: string;
  ko: string;
}

export interface BriefingExample extends Line {
  tip: string;
}

export interface DrillItem {
  id: string;
  level: DrillLevel;
  feeling_cue: string;
  ko_prompt: string;
  target_en: string;
  native_alt: string;
  hint: string;
  speaking_tip: string;
}

/** 비유 그림의 한쪽 칸 */
export interface PictureSide {
  icon: PictureIcon;
  label: string;
  en?: string;
}

export interface Lesson {
  day: number;
  phaseId: PhaseId;
  phase: string;
  title: string;
  target_pattern: string;
  feelingKey: FeelingKey;
  briefing: {
    core_feeling: string;
    metaphor: string;
    picture: [PictureSide, PictureSide];
    examples: BriefingExample[];
    youtube_clip_url: string;
    more_clips: string[];
  };
  drills: DrillItem[];
  roleplay: {
    scenario: string;
    starter_message: string;
    starter_message_ko: string;
    mission_goal: number;
    /** 체험(Mock) 모드에서 차례대로 쓰는 튜터 답변 */
    mock_replies: Line[];
  };
}

/** 정규화된 소문자 문장에서 패턴 사용을 판별. 정규식 또는 같은 모양의 객체 */
export interface Matcher {
  test(normalized: string): boolean;
}

export type ErrorType = 'none' | 'grammar' | 'nuance' | 'konglish' | 'stt_likely';

export interface TutorResponse {
  is_correct: boolean;
  /** matched_patterns가 하나라도 있으면 true */
  pattern_used: boolean;
  /** 이번 문장에서 쓴 패턴의 key */
  matched_patterns: string[];
  user_original: string;
  corrected: string;
  native_upgrade: string;
  error_type: ErrorType;
  korean_explanation: string;
  speaking_tip: string;
  tutor_reply: string;
  tutor_reply_ko: string;
  /** 이번 교정을 가장 잘 설명하는 감각. 레슨의 감각과 다를 수 있습니다. */
  feeling_key?: FeelingKey;
  /** native_upgrade의 한글 뜻. 복습 카드 앞면에 씁니다. (체험 모드에서는 없을 수 있음) */
  meaning_ko?: string;
}

export interface TutorRequest {
  user_transcript: string;
  target_pattern: string;
  /** 레슨의 감각 */
  feeling_key?: FeelingKey;
  scenario: string;
  mission_count: number;
  /** 보스전 멀티 패턴 체크용 */
  target_pattern_keys?: string[];
}

/** 보스전 */
export interface Review {
  id: string;
  title: string;
  phaseId: PhaseId;
  min_pass_count: number;
  scenario: string;
  opening: Line;
  target_patterns: {
    key: FeelingKey;
    sample_trigger_ko: string;
    sample_en: string;
    /** 이 패턴을 끌어내는 튜터 대사 */
    nudge: Line;
  }[];
}

export interface MissionPattern {
  key: FeelingKey;
  pattern: string;
  match: Matcher;
  sample: string;
  tip: string;
  cue?: string;
  trigger_ko?: string;
}

export interface Nudge {
  pattern: string;
  situation: string;
  example_line: string;
}

/** 롤플레잉 한 판. 레슨(같은 패턴 3번)과 보스전(서로 다른 패턴 여러 개)이 함께 씁니다. */
export interface Mission {
  source: string;
  scenario: string;
  opening: Line;
  patterns: MissionPattern[];
  /** true면 같은 패턴은 한 번만 인정 */
  distinct: boolean;
  passAt: number;
  finishAt: number;
  mockReply: (turn: number, used: FeelingKey[]) => Line;
  nudge?: (turn: number, used: FeelingKey[]) => Nudge | undefined;
}

export interface NoteCard extends TutorResponse {
  id: string;
  source: string;
  target_pattern: string;
  createdAt: number;
  /** 이 문장을 말할 때 받은 질문. 뜻이 없는 카드의 앞면에 씁니다. */
  situation_ko?: string;
  /** 간격 반복 단계 0~3 */
  reviewStage: number;
  nextReviewAt: number;
  reviewedAt?: number;
}

/** 중간에 나간 레슨을 이어서 하기 위한 위치 */
export interface Resume {
  day: number;
  step: 'drill' | 'roleplay';
  drill: number;
}

/** 자주 틀리거나 피하는 것. 감각 말고도 3인칭 s와 과거형을 따로 셉니다. */
export type WeakKey = FeelingKey | 'third' | 'past';

export interface AppState {
  /** 커리큘럼 판. 달라지면 진도만 새로 시작합니다. */
  course: number;
  /** 최근에 끝낸 레슨의 day (오래된 것부터 최대 10개). 워밍업이 여기서 문장을 고릅니다. */
  history: number[];
  /** 워밍업에 나온 횟수. 적게 나온 문장부터 다시 냅니다. */
  warmed: Record<string, number>;
  weak: Partial<Record<WeakKey, number>>;
  /** 자가진단 세트별 최고 점수(%) */
  arena: Record<string, number>;
  completedDays: number[];
  passedReviews: string[];
  streak: { count: number; lastDate: string };
  today: { date: string; count: number };
  cards: NoteCard[];
  videos: Record<number, string>;
  resume: Resume | null;
  settings: {
    apiKey: string;
    quiet: boolean;
    slowVoice: boolean;
    autoVoice: boolean;
    /** 말을 멈추면 자동으로 끝내고 보내기 */
    handsFree: boolean;
    /** 말할 차례가 되면 마이크를 저절로 켜기 */
    autoMic: boolean;
    dailyGoal: number;
    dark: boolean;
    /** 영어 글자를 숨기고 소리로만 */
    zeroText: boolean;
    /** 2초 안에 입 떼기 */
    reflex: boolean;
    /** 흘릴 앞부분과 힘줄 단어 표시 */
    accent: boolean;
    /** 자가진단에서 관사와 to 무시 */
    verbFocus: boolean;
  };
}
