import type { Line } from '../types';

/** 1분짜리 요점 카드 */
export interface QuickExpression {
  id: string;
  title: string;
  /** 한 줄 요점 */
  point: string;
  /** 나란히 비교할 두 문장 */
  lines: [Line, Line];
  /** 자세히 배우는 레슨 */
  day: number;
  /** 확인된 원본 링크가 있을 때만 */
  url?: string;
}
const card = (id: string, title: string, point: string, a: [string, string], b: [string, string], day: number, url?: string): QuickExpression =>
  ({ id, title, point, lines: [{ en: a[0], ko: a[1] }, { en: b[0], ko: b[1] }], day, url });

export const SHORTS: QuickExpression[] = [
  card('will', 'will은 방금 정한 말', '전화벨이 울린 지금 정했으면 will, 이미 잡힌 약속이면 ing.', ["I'll open the door!", '내가 문 열게!'], ["I'm seeing Mina at six.", '나 6시에 미나 만나.'], 23),
  card('for-to', 'for vs to', 'to는 지금 가는 물리적 길, for는 원래 목적지(멈춰 있어도 성립).', ["I'm walking to the park.", '나 공원까지 걸어가는 중이야.'], ['This bus is for the airport.', '이 버스는 공항행이야.'], 5),
  card('until-verb', '동사까지만 먼저', '나와 동사까지만 먼저 뱉으면 나머지는 따라온다.', ['I need...', '나 필요해...'], ['I need a new umbrella.', '나 새 우산이 필요해.'], 28),
  card('speak-first', '먼저 뱉고 나중에 고치기', '틀려도 일단 말하고, 다 말한 뒤 한 문장만 업그레이드.', ['I lost my key.', '나 열쇠 잃어버렸어.'], ["I've lost my key.", '나 열쇠 잃어버렸어. (지금도 없어)'], 25, 'https://www.youtube.com/watch?v=1hE-Si_8dFM'),
  card('have-to', '해야 돼 vs 하는 중', '스케줄을 쥐고 있으면 have to, 이미 움직이고 있으면 ing.', ['I have to pack.', '나 짐 싸야 돼.'], ["I'm packing.", '나 짐 싸는 중이야.'], 8),
  card('have-pp', 'have + pp 1분 정리', '해 본 일을 주머니에 넣고 있는 느낌.', ['I ate sushi yesterday.', '나 어제 초밥 먹었어.'], ["I've eaten sushi before.", '나 초밥 먹어 본 적 있어.'], 25),
  card('f-p', 'F vs P', 'F는 윗니로 아랫입술을 물고 바람 새기, P는 닫았다 터뜨리기.', ['My coffee is full.', '내 커피 꽉 찼어.'], ['Please pull the door.', '문을 당겨 주세요.'], 27),
  card('l', 'L은 앞니 두 개 뒤', '혀끝을 앞니 바로 뒤에 붙였다 뗀다.', ["Let's leave early.", '우리 일찍 떠나자.'], ['I love that little lamp.', '나 저 작은 램프 정말 좋아.'], 27),
];

const set = (rows: string): Line[] => rows.trim().split('\n').map((row) => { const [ko, en] = row.trim().split('|'); return { ko, en }; });

/** 미국 일상 표현 10개씩 5세트. 표현은 이 앱에서 새로 골랐습니다. */
export const US_EXPRESSIONS: { id: string; title: string; items: Line[] }[] = [
  { id: 'us1', title: '1탄 · 맞장구', items: set(`
내 말이|Tell me about it.
그럴 만하네|That makes sense.
말도 안 돼|No way!
난 상관없어|I'm good with that.
완전 동의해|I'm with you.
그건 새로 듣는 얘기네|That's news to me.
그럴 수도 있지|It happens.
알아들었어|Got it.
두고 보자|We'll see.
네가 정해|It's up to you.`) },
  { id: 'us4', title: '4탄 · 약속', items: set(`
거의 다 왔어|I'm almost there.
다음에 하자|Let's take a rain check.
나도 끼워 줘|Count me in.
난 빠질게|Count me out.
시간 되면 연락해|Hit me up when you're free.
그날은 안 돼|That day doesn't work for me.
나 갈 준비 됐어|I'm all set.
늦을 것 같아|I'm running late.
가는 중이야|I'm on my way.
이만 가 볼게|I should get going.`) },
  { id: 'us5', title: '5탄 · 위로와 응원', items: set(`
힘내|Hang in there.
네 잘못 아니야|It's not your fault.
별거 아니야|It's no big deal.
천천히 해|Take your time.
잘했어|You nailed it.
난 네 편이야|I've got your back.
걱정 마|Don't worry about it.
다 잘될 거야|It'll work out.
너무 자책하지 마|Don't be so hard on yourself.
행운을 빌어|Fingers crossed.`) },
  { id: 'us7', title: '7탄 · 솔직한 기분', items: set(`
나 완전 지쳤어|I'm wiped out.
기분이 좀 별로야|I'm feeling a little down.
나 지금 들떠 있어|I'm so pumped.
신경 쓰여|It's bugging me.
그럴 기분이 아니야|I'm not in the mood.
나 완전 긴장돼|I'm a nervous wreck.
질렸어|I'm sick of it.
기대돼|I can't wait.
까먹었어|It slipped my mind.
생각이 날 듯 말 듯해|It's on the tip of my tongue.`) },
  { id: 'us8', title: '8탄 · 가게와 식당', items: set(`
그냥 둘러보는 거예요|I'm just looking.
포장해 주세요|To go, please.
내가 살게|It's on me.
나눠서 내자|Let's split the bill.
같은 걸로 주세요|I'll have the same.
이거 다른 사이즈 있어요?|Do you have this in another size?
영수증 필요 없어요|I don't need a receipt.
바가지야|That's a rip-off.
엄청 싸게 샀어|It was a steal.
배불러 죽겠어|I'm stuffed.`) },
];

/** have / get / take 실전 12문제 */
export const HGT_QUIZ = {
  id: 'hgt', title: 'have / get / take 12문제', url: 'https://www.youtube.com/watch?v=M9QK1XsKd7c',
  items: set(`
나 질문 있어|I have a question.
나 표 두 장 구했어|I got two tickets.
이 자리 누가 맡았어?|Is this seat taken?
나 감기 걸렸어 (지금 상태)|I have a cold.
나 감기 옮았어 (걸린 순간)|I got a cold.
이 약 먹어|Take this medicine.
우리 지하철 타자|Let's take the subway.
나 지하철에 올라탔어|I got on the subway.
나 좋은 생각 있어|I have a good idea.
좋은 생각 났어|I got an idea.
사진 한 장 찍어 줄래?|Can you take a picture?
나 답장 받았어|I got a reply.`),
};
