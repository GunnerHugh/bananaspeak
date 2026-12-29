import type { Line } from '../types';

/** 자막을 단계별로 지우며 연습하는 장면. 모두 이 앱에서 새로 쓴 대사입니다. */
export interface DramaLine extends Line { who: string; verb: string }
const s = (who: string, en: string, ko: string, verb: string): DramaLine => ({ who, en, ko, verb });

export const SCENES: { id: string; title: string; lines: DramaLine[] }[] = [
  { id: 'sofa', title: '소파 하나에 친구 둘', lines: [
    s('A', 'What are you doing on my sofa?', '너 내 소파에서 뭐 해?', 'do'),
    s('B', "I'm just taking a quick nap.", '그냥 잠깐 낮잠 자는 거야.', 'take'),
    s('A', 'You said that three hours ago.', '너 그 말 세 시간 전에 했어.', 'say'),
    s('B', 'I kind of lost track of time.', '시간 가는 줄 몰랐네.', 'lose'),
    s('A', 'Did you eat my leftover pizza, too?', '내 남은 피자도 먹었어?', 'eat'),
    s('B', "I'm gonna buy you a new one.", '내가 새로 한 판 사 줄게.', 'buy'),
  ] },
  { id: 'umbrella', title: '비 오는 날의 카페', lines: [
    s('A', "I can't believe you forgot your umbrella again.", '너 또 우산 까먹은 거 믿기지 않는다.', 'forget'),
    s('B', "I didn't forget it. I gave it to a cat.", '까먹은 거 아니야. 고양이한테 줬어.', 'give'),
    s('A', 'You gave your umbrella to a cat?', '우산을 고양이한테 줬다고?', 'give'),
    s('B', 'She looked so cold and wet.', '너무 춥고 젖어 보였단 말이야.', 'look'),
    s('A', 'Okay, sit down. I got you some tea.', '알겠어, 앉아. 차 가져왔어.', 'get'),
    s('B', 'You would have done the same thing.', '너였어도 똑같이 했을 거야.', 'do'),
  ] },
];
