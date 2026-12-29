import { PATTERNS } from '../lib/patterns';
import type { FeelingKey, Mission, Review } from '../types';
import { FEELING_MAP } from './feelingMap';

type Row = [key: FeelingKey, trigger: string, sample: string, nudge: string, nudgeKo: string];
const boss = (id: string, phase: 1 | 2 | 3, title: string, scenario: string, opening: [string, string], rows: Row[]): Review => ({
  id, title, phaseId: `phase${phase}`, min_pass_count: 5, scenario, opening: { en: opening[0], ko: opening[1] },
  target_patterns: rows.map(([key, sample_trigger_ko, sample_en, en, ko]) => ({ key, sample_trigger_ko, sample_en, nudge: { en, ko } })),
});

export const REVIEWS: Review[] = [
  boss('boss-recruit', 1, '금요일 밤 친구와 수다 떨기', '금요일 저녁, 오랜만에 만난 친구와 카페에서 근황 나누기',
    ["Finally, Friday! I'm so happy to see you. How are you?", '드디어 금요일이다! 만나서 너무 좋아. 어떻게 지내?'], [
      ['state_now', '나 완전 지쳤어', "I'm so tired.", 'You look different today. Are you okay?', '너 오늘 좀 달라 보여. 괜찮아?'],
      ['one_verb', '나 여행 가고 싶어', 'I want to take a trip.', 'Do you have any dreams for next year?', '내년에 이루고 싶은 거 있어?'],
      ['do_helper', '나 요즘 커피 안 마셔', "I don't drink coffee these days.", 'Want some coffee? Or is there something you never drink?', '커피 마실래? 아니면 절대 안 마시는 거 있어?'],
      ['have_own', '나 내일 일해야 돼', 'I have to work tomorrow.', 'Are you free tomorrow?', '내일 시간 돼?'],
      ['give_two', '걔가 나한테 선물 줬어', 'She gave me a present.', 'I heard you saw Sora. Did she give you anything?', '소라 봤다며. 걔가 뭐 줬어?'],
      ['to_or_now', '네가 같이 갔으면 좋겠어', 'I want you to come with me.', 'I heard about your trip! Who do you want to go with you?', '여행 얘기 들었어! 누가 같이 갔으면 좋겠어?'],
      ['have_get_take', '나 새 폰 샀어', 'I got a new phone.', 'Is that new? What did you get?', '그거 새 거야? 뭐 샀어?'],
    ]),
  boss('boss-corporal', 2, '새 동네에서 하루 보내기', '이사한 동네에서 옆집 친구와 장보고 약속 잡기',
    ['Welcome to the neighborhood! How do you like it so far?', '우리 동네에 온 걸 환영해! 지금까지 어때?'], [
      ['in_on_at', '우리 역에서 만나자', "Let's meet at the station.", 'We should go out! Where can we meet?', '우리 놀러 가자! 어디서 만날까?'],
      ['same_stuff', '나 빵 좀 사야 돼', 'I need some bread.', "I'm going to the store. What do you need?", '나 가게 가는데 뭐 필요해?'],
      ['long_chunks', '뭐 요리해야 할지 모르겠어', "I don't know what to cook.", 'What are you making for dinner?', '저녁으로 뭐 만들 거야?'],
      ['put_take_get', '이 뚜껑이 안 열려', "I can't get this lid off.", 'You look busy with that jar. What happened?', '그 병이랑 씨름하네. 무슨 일이야?'],
      ['had_pp', '그전엔 여기 와 본 적 없었어', 'I had never been here before that.', 'Did you know this area before you moved?', '이사 오기 전에 이 동네 알았어?'],
      ['would_imagine', '커피 한 잔 주세요', "I'd like a coffee.", 'Hi! I work at this cafe too. What would you like?', '안녕! 나 이 카페에서도 일해. 뭐 줄까?'],
      ['certainty', '나 내일 친구 만나', "I'm meeting a friend tomorrow.", 'What are you doing tomorrow?', '내일 뭐 해?'],
    ]),
  boss('boss-sergeant', 3, '여행 마지막 날 추억 나누기', '여행 마지막 밤, 숙소에서 친구와 돌아보며 내일 떠날 준비하기',
    ["Last night of the trip! I can't believe it. What was the best part?", '여행 마지막 밤이야! 믿기지 않네. 뭐가 제일 좋았어?'], [
      ['would_have', '길 잃었을 수도 있었어', 'We could have gotten lost.', 'Remember that dark road? What could have happened?', '그 어두운 길 기억나? 무슨 일이 있었을 수도 있을까?'],
      ['daily_moves', '나 짐 쌀 거야', "I'm gonna pack my bag.", 'We leave early tomorrow. What are you gonna do now?', '우리 내일 일찍 떠나. 이제 뭐 할 거야?'],
      ['how_ask', '공항까지 얼마나 걸려?', 'How long does it take to the airport?', 'I checked the map. Ask me anything about the airport!', '지도 확인했어. 공항에 대해 뭐든 물어봐!'],
      ['done_noun', '우리 잠 좀 자자', "Let's get some sleep.", "It's midnight already! What should we do?", '벌써 자정이야! 우리 어떡할까?'],
      ['get_in_out', '우리 7시에 택시 타야 돼', 'We have to get in the taxi at seven.', "What's the plan for the morning?", '아침 계획이 뭐야?'],
      ['road_talk', '누가 우리 데리러 와?', 'Who is going to pick us up?', 'When we get home, how do we leave the airport?', '도착하면 공항에서 어떻게 나가지?'],
      ['have_been', '나 계속 걸어서 발 아파', "I've been walking all day.", 'You look so tired. What have you been doing?', '너 진짜 피곤해 보여. 뭐 하고 있었어?'],
    ]),
];

export function reviewMission(review: Review): Mission {
  /** 아직 안 쓴 패턴을 돌아가며 하나씩 유도합니다. */
  const next = (turn: number, used: FeelingKey[]) => {
    const left = review.target_patterns.filter((p) => !used.includes(p.key));
    return left[turn % left.length] as (typeof left)[number] | undefined;
  };
  return {
    source: '보스전',
    scenario: review.scenario,
    opening: review.opening,
    patterns: review.target_patterns.map((p) => ({
      key: p.key, pattern: FEELING_MAP[p.key].pattern, match: PATTERNS[p.key], cue: FEELING_MAP[p.key].cueBadge,
      trigger_ko: p.sample_trigger_ko, sample: p.sample_en, tip: FEELING_MAP[p.key].soundRule,
    })),
    distinct: true,
    passAt: review.min_pass_count,
    finishAt: review.target_patterns.length,
    mockReply: (turn, used) => next(turn, used)?.nudge ?? { en: 'Tell me more!', ko: '더 얘기해 줘!' },
    nudge: (turn, used) => {
      const p = next(turn, used);
      return p && { pattern: FEELING_MAP[p.key].pattern, situation: p.sample_trigger_ko, example_line: p.nudge.en };
    },
  };
}
