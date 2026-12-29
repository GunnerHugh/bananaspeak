export type PhaseId = 'phase1' | 'phase2' | 'phase3';

export type DrillLevel = 'core' | 'expand' | 'natural';

export type FeelingKey =
  | 'have_pp'
  | 'pp_tag'
  | 'would_have'
  | 'feel_like'
  | 'used_to'
  | 'supposed_to'
  | 'not_like'
  | 'if_i_were_you';

/** 문장에서 직접 찾아내는 패턴. pp_tag는 다른 패턴을 돕는 감각이라 따로 세지 않습니다. */
export type PatternKey = Exclude<FeelingKey, 'pp_tag'>;

export interface FeelingEntry {
  key: FeelingKey;
  pattern: string;
  /** 예: "완료 상태 보유", "상상 채널 ON" */
  cueBadge: string;
  /** 한 줄 감각 정의 (문법 용어 0%) */
  coreFeeling: string;
  /** 1초 만에 그려지는 비유 */
  metaphor: string;
  /** 대표 연음/축약 소리 팁 */
  soundRule: string;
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

/** curriculum.json 한 레슨의 모양 */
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
    examples: BriefingExample[];
    /** 비워 두면 레슨 화면에서 사용자가 직접 링크를 넣을 수 있습니다. */
    youtube_clip_url?: string;
  };
  drills: DrillItem[];
  roleplay: {
    scenario: string;
    starter_message: string;
    starter_message_ko: string;
    mission_goal: number;
  };
}

/** 정규화된 소문자 문장에서 패턴 사용을 판별. 정규식 또는 같은 모양의 객체 */
export interface Matcher {
  test(normalized: string): boolean;
}

/** 화면에서 쓰는 레슨: JSON 내용에 판별식과 체험 모드 대사를 더한 것 */
export interface PlayableLesson extends Lesson {
  feelingKey: PatternKey;
  match: Matcher;
  /** 체험(Mock) 모드에서 차례대로 쓰는 튜터 답변 */
  mockReplies: Line[];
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

/** reviewMissions.json 한 보스전의 모양 */
export interface Review {
  id: string;
  title: string;
  difficulty: 'normal' | 'challenge';
  min_pass_count: number;
  scenario: string;
  starter_message: string;
  starter_message_ko: string;
  target_patterns: {
    key: PatternKey;
    pattern: string;
    feeling_cue: string;
    sample_trigger_ko: string;
    sample_en: string;
  }[];
  tutor_nudges: { target_key: PatternKey; prompt_hint_ko: string; sample_tutor_line: string }[];
}

export interface MissionPattern {
  key: PatternKey;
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
  mockReply: (turn: number, used: PatternKey[]) => Line;
  nudge?: (turn: number, used: PatternKey[]) => Nudge | undefined;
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

export interface AppState {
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
    dailyGoal: number;
    dark: boolean;
  };
}
