import { PATTERNS } from '../lib/patterns';
import type { Line, Mission, PatternKey, Review } from '../types';
import { LESSONS } from './lessons';
import reviews from './reviewMissions.json';

/* 보스전 내용은 reviewMissions.json에서 고칩니다. 여기에는 체험(Mock) 모드에만 필요한 대사를 둡니다. */
const say = (en: string, ko: string): Line => ({ en, ko });

export const REVIEWS = reviews as Review[];

/** tutor_nudges의 sample_tutor_line 해석 */
const NUDGE_KO: Record<string, Partial<Record<PatternKey, string>>> = {
  'review-week1-casual': {
    used_to: '그나저나, 우리 대학 때 금요일마다 얼마나 정신없이 놀았는지 기억나?',
    if_i_were_you: '사실 나 헬스장 끊고 실내 자전거 살까 생각 중이야. 너라면 어떻게 할래?',
    would_have: '내가 문자하길 잘했네! 오늘 안 만났으면 뭐 했을 거야?',
  },
  'review-week1-work': {
    not_like: '잠깐, 4번 슬라이드에 작은 오타가 하나 있는 것 같아. 고객이 난리 치지 않았으면 좋겠는데.',
    feel_like: '그래서, 남은 오후엔 뭐 하고 싶어?',
    if_i_were_you: '다음 주 일정에 대해 팀장님께 지금 메일을 보낼지 월요일까지 기다릴지 고민이야. 너라면 어떻게 할래?',
  },
};

/** 넛지가 없는 패턴을 끌어내는 대사 */
const EXTRA_LINES: Record<string, Partial<Record<PatternKey, Line>>> = {
  'review-week1-casual': {
    have_pp: say('So, catch me up! Have you done anything fun lately?', '근황 좀 들려줘! 요즘 재밌는 거 했어?'),
    supposed_to: say("Wait, didn't you have plans tonight? Why are you free?", '잠깐, 너 오늘 약속 있지 않았어? 어떻게 시간이 났어?'),
    feel_like: say("It's getting loud in here. What do you feel like doing next?", '여기 점점 시끄러워진다. 이제 뭐 하고 싶어?'),
    not_like: say("I feel so bad for not calling you more. You're mad, aren't you?", '더 자주 연락 못 해서 너무 미안해. 너 화났지?'),
  },
  'review-week1-work': {
    have_pp: say('Nice! Have you told the team yet?', '좋아! 팀에는 벌써 말했어?'),
    supposed_to: say('What a week. What was the original plan, again?', '정말 힘든 한 주였어. 원래 계획이 뭐였더라?'),
    would_have: say('That was close! What would have happened if we had missed it?', '아슬아슬했다! 마감 놓쳤으면 어떻게 됐을까?'),
    used_to: say("You're so fast now! Were you always this quick?", '너 이제 진짜 빠르다! 원래 이렇게 빨랐어?'),
  },
};

export function reviewMission(review: Review): Mission {
  /** 아직 안 쓴 패턴을 돌아가며 하나씩 유도합니다. */
  const nextKey = (turn: number, used: PatternKey[]) => {
    const left = review.target_patterns.filter((p) => !used.includes(p.key));
    return left[turn % left.length]?.key;
  };
  const nudgeFor = (key?: PatternKey) => review.tutor_nudges.find((n) => n.target_key === key);

  return {
    source: '보스전',
    scenario: review.scenario,
    opening: { en: review.starter_message, ko: review.starter_message_ko },
    patterns: review.target_patterns.map((p) => ({
      key: p.key,
      pattern: p.pattern,
      match: PATTERNS[p.key],
      cue: p.feeling_cue,
      trigger_ko: p.sample_trigger_ko,
      sample: p.sample_en,
      tip: LESSONS.find((l) => l.key === p.key)?.briefing.examples[0].tip ?? '',
    })),
    distinct: true,
    passAt: review.min_pass_count,
    finishAt: review.target_patterns.length,
    mockReply: (turn, used) => {
      const key = nextKey(turn, used);
      const nudge = nudgeFor(key);
      if (key && nudge) return say(nudge.sample_tutor_line, NUDGE_KO[review.id]?.[key] ?? '');
      return (key && EXTRA_LINES[review.id]?.[key]) || say('Tell me more!', '더 얘기해 줘!');
    },
    nudge: (turn, used) => {
      const key = nextKey(turn, used);
      const pattern = review.target_patterns.find((p) => p.key === key);
      if (!pattern) return undefined;
      const nudge = nudgeFor(key);
      return {
        pattern: pattern.pattern,
        situation: nudge?.prompt_hint_ko ?? pattern.sample_trigger_ko,
        example_line: nudge?.sample_tutor_line ?? '',
      };
    },
  };
}
