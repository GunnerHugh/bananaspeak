import { PATTERNS } from '../lib/patterns';
import type { Curriculum, Lesson, Line, Mission, PatternKey } from '../types';
import curriculum from './curriculum.json';

/*
 * 학습 내용은 curriculum.json에서 고칩니다.
 * 여기에는 JSON에 담을 수 없는 것만 둡니다: 패턴 판별식과 체험(Mock) 모드 대사.
 * 레슨을 추가하면 같은 day로 EXTRAS와 Scene.tsx의 그림도 추가해 주세요.
 */
const say = (en: string, ko: string): Line => ({ en, ko });

const EXTRAS: Record<number, { key: PatternKey; mockReplies: Line[] }> = {
  1: {
    key: 'have_pp',
    mockReplies: [
      say("Gotcha! There's a new ramen place downtown. Have you ever been there?", '그렇구나! 시내에 새 라면집 생겼는데, 가본 적 있어?'),
      say('Nice. How was your day? Have you finished all your work?', '좋아. 오늘 어땠어? 일은 다 끝냈어?'),
      say('Same here! Have you seen anything good on Netflix lately?', '나도! 요즘 넷플릭스에서 재밌는 거 봤어?'),
      say("Cool! What's the spiciest food you've ever tried?", '멋지다! 지금까지 먹어본 것 중 제일 매운 게 뭐야?'),
    ],
  },
  2: {
    key: 'feel_like',
    mockReplies: [
      say('Sounds cozy! What do you feel like eating?', '아늑하겠다! 뭐 먹고 싶어?'),
      say("Yum! Do you feel like watching something, or are you too tired?", '맛있겠다! 뭐 볼 기분이야, 아니면 너무 피곤해?'),
      say('Fair enough. What if the rain stops? Do you feel like going out?', '그럴 만해. 비가 그치면? 나가고 싶어?'),
      say("Okay! Is there anything you don't feel like doing today?", '좋아! 오늘 하기 싫은 건 있어?'),
    ],
  },
  3: {
    key: 'would_have',
    mockReplies: [
      say('Phew! What would the boss have said?', '휴! 상사가 뭐라고 했을까?'),
      say("I can imagine! What would you have done if the meeting had started without you?", '상상된다! 너 없이 회의가 시작됐으면 어떻게 했을 거야?'),
      say('Ha! And if you had taken a taxi instead?', '하하! 택시를 탔더라면 어땠을까?'),
      say('Wow, lucky you. Would you have called me for help?', '와, 운 좋았네. 나한테 도와달라고 전화했을 거야?'),
    ],
  },
  4: {
    key: 'used_to',
    mockReplies: [
      say('Wow, things change! What did you use to do on weekends?', '와, 많이 변했네! 예전엔 주말에 뭐 했어?'),
      say('Oh, I remember that! Did you use to stay up late, too?', '아, 기억나! 늦게까지 안 자기도 했어?'),
      say('Those were the days! What music did you use to listen to?', '그때가 좋았지! 어떤 음악 듣곤 했어?'),
      say("Really? Is there anything you didn't use to like, but love now?", '정말? 예전엔 싫어했는데 지금은 좋아하는 거 있어?'),
    ],
  },
  5: {
    key: 'supposed_to',
    mockReplies: [
      say("Aw, too bad! What about tomorrow? Any plans?", '아, 아쉽다! 내일은? 계획 있어?'),
      say('Busy weekend! Do you know what the weather is supposed to be like?', '바쁜 주말이네! 날씨는 어떻대?'),
      say("Got it. Can't you just skip it? I won't tell anyone!", '알겠어. 그냥 빠지면 안 돼? 아무한테도 말 안 할게!'),
      say('Okay, okay. What time are you supposed to be done?', '그래, 알겠어. 몇 시에 끝나기로 돼 있어?'),
    ],
  },
  6: {
    key: 'not_like',
    mockReplies: [
      say('Phew, thanks. But I also missed your call! Are you upset?', '휴, 고마워. 근데 네 전화도 못 받았어! 화났어?'),
      say("You're so chill. I still feel like the worst friend ever.", '너 진짜 쿨하다. 그래도 난 최악의 친구 같아.'),
      say('Okay, but what if everyone thinks I was ignoring you?', '알겠어, 근데 다들 내가 널 무시했다고 생각하면 어쩌지?'),
      say('Haha, true. Should I buy you dinner to make up for it?', '하하, 맞아. 미안하니까 저녁 살까?'),
    ],
  },
  7: {
    key: 'if_i_were_you',
    mockReplies: [
      say("Good point! Also, my friend hasn't texted me back. What should I do?", '좋은 지적이야! 그리고 친구가 답장을 안 해. 어떡하지?'),
      say("Hmm, I didn't think of that. What about my job? I kind of want to quit.", '음, 그 생각은 못 했네. 직장은? 좀 그만두고 싶어.'),
      say("You're so helpful! Should I talk to my boss first?", '정말 도움 된다! 상사랑 먼저 얘기해야 할까?'),
      say("Okay, but I'm still nervous. Any other advice?", '알겠어, 근데 아직 떨려. 다른 조언 있어?'),
    ],
  },
};

export const LESSONS: Lesson[] = (curriculum as Curriculum[]).map((c) => {
  const extra = EXTRAS[c.day];
  return {
    ...c,
    ...extra,
    match: PATTERNS[extra.key],
    drills: c.drills.map(({ ko, ko_prompt, ...d }) => ({ ...d, ko: ko ?? ko_prompt ?? '' })),
  };
});

export function lessonMission(lesson: Lesson): Mission {
  const { scenario, starter_message, starter_message_ko, mission_goal } = lesson.roleplay;
  const [example] = lesson.briefing.examples;
  return {
    source: `Day ${lesson.day}`,
    scenario,
    opening: { en: starter_message, ko: starter_message_ko },
    patterns: [
      // 첫 예문의 팁이 패턴 자체의 발음 팁입니다.
      { key: lesson.key, pattern: lesson.target_pattern, match: lesson.match, sample: example.en, tip: example.tip },
    ],
    distinct: false,
    passAt: mission_goal,
    finishAt: mission_goal,
    mockReply: (turn) => lesson.mockReplies[turn % lesson.mockReplies.length],
  };
}
