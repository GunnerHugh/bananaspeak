import type { Line, WeakKey } from '../types';

export interface DiagnosticItem extends Line {
  id: string;
  /** 어느 쪽 뼈대인지 */
  side: string;
  weak: WeakKey;
}
export interface Stage { label: string; seconds: number; shuffle: boolean }
export interface Diagnostic {
  id: string;
  title: string;
  sides: string[];
  url: string;
  stages: Stage[];
  items: DiagnosticItem[];
}

const THREE: Stage[] = [
  { label: '느리게', seconds: 3, shuffle: false },
  { label: '보통', seconds: 2, shuffle: false },
  { label: '1초 셔플', seconds: 1, shuffle: true },
];
/** 1번만 네 단계: 1초로 순서대로 한 번, 섞어서 한 번 */
const FOUR: Stage[] = [...THREE.slice(0, 2), { label: '1초', seconds: 1, shuffle: false }, { label: '1초 셔플', seconds: 1, shuffle: true }];

/** rows의 한 줄은 동사 하나, 한 줄 안의 문장은 sides 순서대로 "한글|영어" */
function test(no: number, title: string, sides: [string, WeakKey][], video: string, rows: string[][], stages = THREE): Diagnostic {
  return {
    id: `d${no}`, title: `${no}. ${title}`, sides: sides.map(([s]) => s), url: `https://www.youtube.com/watch?v=${video}`, stages,
    items: rows.flatMap((row, r) => row.map((cell, i) => {
      const [ko, en] = cell.split('|');
      return { id: `d${no}-${r}-${i}`, side: sides[i][0], weak: sides[i][1], ko, en };
    })),
  };
}

export const DIAGNOSTICS: Diagnostic[] = [
  test(1, '기본 시제', [['지금', 'do_helper'], ['will', 'certainty'], ['지난 일', 'past'], ['can', 'would_imagine']], 'EAUf9O6xgeY', [
    ['나 매일 걸어.|I walk every day.', '나 내일 걸을게.|I will walk tomorrow.', '나 어제 걸었어.|I walked yesterday.', '나 걸을 수 있어.|I can walk.'],
    ['나 커피 마셔.|I drink coffee.', '나 커피 마실게.|I will drink coffee.', '나 커피 마셨어.|I drank coffee.', '나 커피 마실 수 있어.|I can drink coffee.'],
    ['우리 저녁 요리해.|We cook dinner.', '우리가 저녁 요리할게.|We will cook dinner.', '우리 저녁 요리했어.|We cooked dinner.', '우리 저녁 요리할 수 있어.|We can cook dinner.'],
    ['나 영어 말해.|I speak English.', '나 영어로 말할게.|I will speak English.', '나 영어로 말했어.|I spoke English.', '나 영어 할 수 있어.|I can speak English.'],
  ], FOUR),
  test(2, 'Are you vs Do you', [['Do you', 'do_helper'], ['Are you', 'be_state']], 'eJsY_cJYL5w', [
    ['너 거기 가? (평소에)|Do you go there?', '너 거기 가는 중이야?|Are you going there?'],
    ['너 신발 팔아? (평소에)|Do you sell shoes?', '너 네 차 파는 중이야?|Are you selling your car?'],
    ['너 밤에 공부해? (평소에)|Do you study at night?', '너 지금 공부하는 중이야?|Are you studying now?'],
    ['너 일기 써? (평소에)|Do you write a diary?', '너 이메일 쓰는 중이야?|Are you writing an email?'],
    ['너 엄마한테 전화해? (평소에)|Do you call your mom?', '너 지금 전화하는 중이야?|Are you calling now?'],
  ]),
  test(3, '3인칭 과거 vs 현재', [['지금', 'third'], ['지난 일', 'past']], 'QNzb6FFqJpU', [
    ['데이비드는 6시에 집에 가.|David goes home at six.', '데이비드는 6시에 집에 갔어.|David went home at six.'],
    ['세라는 금요일마다 피자 먹어.|Sarah eats pizza on Fridays.', '세라는 금요일에 피자 먹었어.|Sarah ate pizza on Friday.'],
    ['데이비드는 버스 타.|David takes the bus.', '데이비드는 버스 탔어.|David took the bus.'],
    ['세라는 피자 만들어.|Sarah makes pizza.', '세라는 피자 만들었어.|Sarah made pizza.'],
    ['데이비드는 시간 있어.|David has time.', '데이비드는 시간 있었어.|David had time.'],
  ]),
  test(4, 'I go vs I want to go', [['그냥 하기', 'do_helper'], ['하고 싶기', 'one_verb']], 'RjQntLpAoB4', [
    ['나 일찍 자.|I sleep early.', '나 일찍 자고 싶어.|I want to sleep early.'],
    ['나 걔한테 책 줘.|I give him books.', '나 걔한테 책 주고 싶어.|I want to give him a book.'],
    ['나 집에서 공부해.|I study at home.', '나 집에서 공부하고 싶어.|I want to study at home.'],
    ['나 아침 만들어.|I make breakfast.', '나 아침 만들고 싶어.|I want to make breakfast.'],
    ['나 여기서 기다려.|I wait here.', '나 여기서 기다리고 싶어.|I want to wait here.'],
  ]),
  test(5, "I'm going vs I have to", [['하는 중', 'one_verb'], ['해야 함', 'have_own']], 'Ffgln8NQ2CY', [
    ['나 집에 가는 중이야.|I am going home.', '나 집에 가야 돼.|I have to go home.'],
    ['나 숙제 하는 중이야.|I am doing my homework.', '나 숙제 해야 돼.|I have to do my homework.'],
    ['나 선생님한테 물어보는 중이야.|I am asking my teacher.', '나 선생님한테 물어봐야 돼.|I have to ask my teacher.'],
    ['나 네 펜 쓰는 중이야.|I am using your pen.', '나 네 펜 써야 돼.|I have to use your pen.'],
    ['나 은행에 전화하는 중이야.|I am calling the bank.', '나 은행에 전화해야 돼.|I have to call the bank.'],
  ]),
  test(6, 'I go vs I wanted to go', [['그냥 하기', 'do_helper'], ['하고 싶었음', 'past']], '_cqJai3JaQE', [
    ['나 거기 가.|I go there.', '나 거기 가고 싶었어.|I wanted to go there.'],
    ['나 행복을 느껴.|I feel happy.', '나 행복을 느끼고 싶었어.|I wanted to feel happy.'],
    ['나 그의 이름을 기억해.|I remember his name.', '나 그의 이름을 기억하고 싶었어.|I wanted to remember his name.'],
    ['나 항상 좋은 식당을 찾아내.|I always find good restaurants.', '나 좋은 식당을 찾고 싶었어.|I wanted to find a good restaurant.'],
    ['나 답을 알아.|I know the answer.', '나 답을 알고 싶었어.|I wanted to know the answer.'],
  ]),
  test(7, 'I was -ing vs I had to', [['하던 중', 'one_verb'], ['해야 했음', 'have_own']], 'dv4uZeXrxDQ', [
    ['나 집에 가던 중이었어.|I was going home.', '나 집에 가야 했어.|I had to go home.'],
    ['나 우유 사던 중이었어.|I was buying milk.', '나 우유 사야 했어.|I had to buy milk.'],
    ['나 뉴스 보던 중이었어.|I was watching the news.', '나 뉴스 봐야 했어.|I had to watch the news.'],
    ['나 이메일 쓰던 중이었어.|I was writing an email.', '나 이메일 써야 했어.|I had to write an email.'],
    ['나 방 청소하던 중이었어.|I was cleaning my room.', '나 방 청소해야 했어.|I had to clean my room.'],
  ]),
  test(8, 'I had to vs I was trying to', [['해야 했음', 'have_own'], ['하려던 중', 'one_verb']], 'eF7GeNcg51Y', [
    ['나 책을 추천해야 했어.|I had to recommend a book.', '나 책을 추천하려던 중이었어.|I was trying to recommend a book.'],
    ['나 현금으로 내야 했어.|I had to pay in cash.', '나 현금으로 내려던 중이었어.|I was trying to pay in cash.'],
    ['나 비밀번호 바꿔야 했어.|I had to change my password.', '나 비밀번호 바꾸려던 중이었어.|I was trying to change my password.'],
    ['나 빨리 먹어야 했어.|I had to eat fast.', '나 빨리 먹으려던 중이었어.|I was trying to eat fast.'],
    ['나 택시 잡아야 했어.|I had to get a taxi.', '나 택시 잡으려던 중이었어.|I was trying to get a taxi.'],
  ]),
];
