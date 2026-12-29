import type { FeelingEntry, FeelingKey, PhaseId } from '../types';

/** AI 튜터와 UI 마이크로카피에서 절대 쓰지 않을 교과서 문법 금지어 */
export const FORBIDDEN_GRAMMAR_JARGON = [
  '현재완료', '과거완료', '과거분사', '가정법', '종속접속사', '동명사', '수동태', '관계대명사', '관계부사', '분사구문', 'to부정사',
  '사역동사', '지각동사', '가산명사', '불가산명사', '1형식', '2형식', '3형식', '4형식', '5형식',
] as const;

const entry = (key: FeelingKey, pattern: string, cueBadge: string, coreFeeling: string, metaphor: string, soundRule: string, video: string): FeelingEntry =>
  ({ key, pattern, cueBadge, coreFeeling, metaphor, soundRule, url: `https://www.youtube.com/watch?v=${video}` });

const ENTRIES: FeelingEntry[] = [
  entry('one_verb', '동사 1개 + to / ing / pp', '동사 1개 법칙', '한 문장에 살아 있는 동사는 딱 하나. 뒤에 오는 동사는 to(앞으로), ing(하는 중), pp(당함·끝남)로 죽인다',
    '왕은 한 명뿐인 왕국. 두 번째 동사는 왕관을 벗고 들어온다', "살아 있는 동사에만 힘을 주고 to는 '터/투'로 약하게 흘려요.", 'lgPJSg35WWQ'),
  entry('do_helper', "do / don't + 행동", '쫄병 do', '행동 동사는 직접 안 움직인다. 물을 때도 아니라고 할 때도 쫄병 do를 앞세운다',
    '대장은 뒤에 앉아 있고 쫄병 do가 먼저 뛰어나가는 그림', "Do you, What do you는 '워류'처럼 빠르게 흘려요.", 'lgPJSg35WWQ'),
  entry('be_state', 'be + 상태', '상태 그 자체', "be는 '있다/되다/이다'가 아니라 그냥 '상태'. being을 넣으면 지금만 그렇게 구는 중",
    '이마에 붙은 상태 표시등. being은 잠깐 깜빡이는 불', "I am은 I'm으로 0.1초 만에 줄여요.", 'Ih5A7HZmh5s'),
  entry('state_now', 'am / is + 지금 상태', '지금 상태', "우리말로 '늦었어, 화났어, 망가졌어'여도 지금 그 상태면 영어는 지금(am/is)으로 말한다",
    "지금 찍은 상태 사진. '늦었어'도 사진 속 나는 지금 늦어 있다", "I'm, it's는 스치듯 넘기고 late, broken 같은 상태 말에 힘을 줘요.", 'Yc54CxJLsK8'),
  entry('direct_touch', '직접 닿기 vs 징검다리', '닿나, 건너나', '대상에 힘이 직접 닿으면 바로 붙이고, 안 닿으면 전치사 징검다리를 하나 놓는다',
    '공을 차면 발이 공에 닿지만, 손을 흔들면 허공을 건너야 상대에게 간다', "knock on, worry about의 다리는 작게, 앞뒤 핵심어는 크게 말해요.", '_0EOeED4h3o'),
  entry('give_two', '주다 + 받는 사람 + 물건', '받는 사람 한 칸', '주는 동사 뒤에 받는 사람 자리가 한 칸 더 생긴다. 사람 먼저, 물건은 나중',
    '택배 상자. 받는 사람을 먼저 적고 내용물을 적는다', "gave me는 '게이미', sent him은 '센팀'처럼 붙여 앞을 빠르게 넘겨요.", 'feZE5iIglJ0'),
  entry('to_or_now', '사람 + (to) + 행동', '나중 vs 지금 당장', '상대를 존중하며 나중을 바라면 to를 넣고, 지금 당장 하게 만들면 to 없이 바로 붙인다',
    'to는 상대에게 건네는 초대장. to가 없으면 등을 바로 떠미는 손', "want you to는 '워뉴루'처럼 뭉치고 뒤 행동에 힘을 줘요.", 'DikgkW39u1M'),
  entry('have_own', 'have = 갖고 있다', '가지다/소유', '물건도, 해야 할 일도, 시켜 둔 일도, 해 본 경험도 have 하나로 전부 손에 쥔다',
    '주머니 하나에 물건, 스케줄, 경험을 다 넣고 다니는 느낌', "I have to는 'afta/해프터', I've는 '아이브'로 줄여요.", 'NKx2IQI4rGQ'),
  entry('five_verbs', 'get · give · have · make · take · do', '5대 방향 동사', '어려운 단어 대신 방향으로 말한다. 들어오면 get, 나가면 give, 쥐면 have, 만들면 make, 집으면 take, 해치우면 do',
    '나를 가운데 두고 물건이 들어오고 나가는 화살표', "뜻은 뒤의 명사가 실어 나르니 make a, take a는 '메이커, 테이커'로 붙여요.", 'KNQimL7uiXA'),
  entry('have_get_take', 'have vs get vs take', '보유·변화·선택', '이미 갖고 있으면 have, 없다가 생기면 get, 여럿 중에 골라 집으면 take',
    '냉장고 안의 우유는 have, 사 오면 get, 진열대에서 집으면 take', "get a, got it은 t를 'ㄹ'로 굴려 '게러, 가릿'처럼 이어요.", 'hKgYqnCqQ50'),
  entry('long_chunks', '덩어리 + -ing / to', '덩어리 연결', '긴 문장은 외우는 게 아니라 짧은 덩어리를 -ing와 to로 이어 붙이는 것',
    '기차 칸을 하나씩 연결하는 느낌. to와 -ing가 연결 고리', '연결 고리 for, to, in은 힘을 빼고 핵심어만 세게 말해요.', 'ciIA-sUgN_E'),
  entry('same_stuff', 'some + 안 세는 것', '잘라도 똑같나', '잘라도 똑같은 성질이면 세지 않고 some을 붙인다. 하나하나 다르면 a나 s를 붙인다',
    '빵은 뜯어도 빵, 샌드위치는 반을 가르면 반쪽짜리', "some은 '슴'으로 약하게, 뒤 명사에 힘을 줘요.", 'YuAtwyulLjo'),
  entry('a_to_the', 'a → the', '처음 보면 a, 아는 거면 the', '처음 꺼낼 땐 여럿 중 하나(a), 서로 아는 그것이 되면 the. 활동 자체를 말할 땐 아무것도 안 붙인다',
    '처음엔 흐릿한 배경 인물(a), 다시 나오면 핀 조명을 받는다(the)', "a와 the는 '어, 더'로 짧게 스치고 뒤 명사로 바로 넘어가요.", 'ryR9-g5WLAE'),
  entry('in_on_at', 'in / on / at', '공간·면·점', 'in은 둘러싸인 공간, on은 닿은 면이나 달력 한 칸, at은 콕 찍은 점',
    '지도를 확대하는 느낌. 동네(in)에서 길 위(on)로, 핀 하나(at)로', "전치사는 거의 안 들릴 만큼 '어'로 흘려요.", 'Ytw43WnDhuQ'),
  entry('put_take_get', 'put / take vs get', '손동작 vs 결과', '손으로 바로 옮기면 put과 take, 애쓰거나 걸림돌을 넘어 결과가 바뀌면 get',
    '반지를 빼면 take off, 비눗물까지 묻혀 겨우 빼면 get off', "put it on은 '푸리런', get it off는 '게리러프'처럼 이어요.", 'H-n5CABledE'),
  entry('had_pp', 'had + pp', '과거 속 경험', '과거의 그때, 이미 손에 쥐고 있던 경험. 그날의 나는 벌써 겪어 본 사람이다',
    '옛날 사진 속 내 가방에 이미 들어 있던 기념품', "앞의 had는 가볍게 스치고 뒤 핵심 단어에 힘을 줘요.", 'rpq-3sUlokk'),
  entry('would_imagine', 'would / could', '상상 채널 ON', 'will과 can은 현실 채널, would와 could는 상상 채널. 내 현실을 강요하지 않으니 공손해진다',
    '현실의 원은 늘 조금 찌그러져 있고, 머릿속 원은 완벽하다. would는 그 머릿속 이야기', "would는 '우드/우', would like to는 '아이들라익터'로 뭉쳐요.", 'BDqyeBfp1Zs'),
  entry('would_have', 'would / could have + pp', '상상+완료', '상상 속에서는 이미 했지만 현실에서는 안 한 일. 아쉬움과 안도가 묻어난다',
    '이미 끝난 경기를 다른 결말로 다시 돌려 보는 느낌', "would have는 '우레', could have는 '쿠레'로 툭 넘겨요.", '6WTa2-lGKvY'),
  entry('daily_moves', "I'm gonna ~ / Can you ~?", '동작 퀵 루프', '하루 동작을 두 틀에 넣고 돌린다. 내가 할 거면 I\'m gonna, 부탁이면 Can you',
    '똑같은 레일 위로 동작 카드만 계속 갈아 끼우는 느낌', "I'm gonna는 '암거너', Can you는 '크뉴'로 흘리고 동작에 힘을 줘요.", 'Hs5wnuWg9e0'),
  entry('two_second', '한 문장 6단 변신', '2초의 법칙', '한 문장을 긍정, 부정, 질문, 과거로 2초 안에 바꾼다. 생각하지 말고 입이 먼저 가게 한다',
    '기어를 바꾸듯 같은 문장을 철컥철컥 넘기는 느낌', "doesn't, didn't의 t는 터뜨리지 말고 숨만 막고 넘어가요.", 'mTjJNxsOZ04'),
  entry('front_fast', '앞은 빠르게, 핵심은 세게', '전반부 가속화', '앞부분은 누구나 아는 말이라 흘려보내고, 진짜 하고 싶은 말에만 힘을 준다',
    '활주로를 빠르게 달리다 핵심 단어에서 이륙하는 비행기', "What are you는 '워류', I just wanna는 '아저스워너'로 밀어요.", '1co8XUM7Hbg'),
  entry('rhythm', '강세 박자 + 연음', '강세·축약', '글자마다 똑같이 치지 말고 센 박자만 친다. 나머지는 줄이고 잇고 날린다',
    '또박또박 치는 실로폰 말고, 쿵 치고 사이를 흘리는 드럼', "just, got, last의 끝 t는 목을 울리지 말고 끊어요. 사이에 낀 t/d는 'ㄹ'로 굴려요.", 'j1PqTO_dSqg'),
  entry('certainty', '현재 · ing · gonna · will', '확실성 신호등', '미래는 시제가 아니라 확실한 정도로 고른다. 시간표면 현재, 준비 끝났으면 ing, 마음만 먹었으면 gonna, 방금 정했으면 will',
    '초록불에서 빨간불로 갈수록 덜 확실해지는 4칸 신호등', "I'm gonna는 '암거너', I'll은 '아을'로 짧게 넘겨요.", '2ISOHQy8q7Q'),
  entry('get_be', 'get(변화) ↔ be(상태)', '변화 → 상태', 'get은 바뀌는 순간, be는 바뀐 다음의 상태. 둘은 늘 짝으로 다닌다',
    '불을 켜는 손가락이 get, 켜져 있는 방이 be', "get up은 '게럽', get angry는 '게랭그리'처럼 굴려 이어요.", 'sOtCS6DmMsw'),
  entry('have_been', 'have been / have + pp', '지금까지 연결', '과거로만 말하면 지금과 끊긴 옛날 얘기. have를 쓰면 그때부터 지금까지 끈이 이어진다',
    '끊어진 연과 아직 손에 줄을 쥐고 있는 연', "I've been은 '아이빈'으로 뭉치고 뒤 단어에 힘을 줘요.", 'o9eDgGeQgGI'),
  entry('how_ask', 'How + 무엇이든', '만능 질문 How', 'How 하나로 상태, 가격, 나이, 거리, 시간, 계획까지 다 묻는다',
    '날만 갈아 끼우면 다 되는 만능 드라이버', "How are you는 '하아유'로 흘리고 뒤 핵심어를 올려요.", 'RUAXd4fqlFE'),
  entry('lips_loose', '입술 풀기 + F / P / L', '입술 힘 빼기', '입술은 모으지 않고 풀어 두고, 힘 없는 첫음절은 흘려보낸다. F, P, L만 자리를 정확히',
    '껌을 씹듯 느슨한 입. F는 바람, P는 폭죽, L은 앞니 뒤 버튼', 'F는 바람 새기, P는 입술 닫았다 터뜨리기, L은 앞니 두 개 뒤에 혀끝을 대요.', '99V2b90Y1eE'),
  entry('lens_zoom', '나 → 행동 → 대상 → 공간', '렌즈 넓히기', '뒤에서 거꾸로 풀지 말고 나부터 시작해 카메라를 뒤로 빼듯 넓혀 간다',
    '내 얼굴에서 시작해 손, 책상, 건물까지 천천히 줌아웃하는 카메라', '공간을 넓힐 때마다 on, in, at은 흘리고 뒤 명사에 힘을 줘요.', 'jl4FqK3k3Wg'),
  entry('done_noun', 'have / take / get + 완결된 일', '일 하나로 묶기', '동작을 이리저리 설명하는 대신 완결된 일 하나로 묶어 have, take, get에 얹는다',
    '흩어진 동작을 상자 하나에 담아 리본을 묶는 느낌', "take a look은 '테이컬룩'으로 붙이고 look에 힘을 줘요.", 'SeYP6oUFpVE'),
  entry('get_in_out', 'go / come vs get in / out / on / off', '과정 vs 결과', 'go와 come은 가는 과정, get은 걸림돌을 넘어 안팎이 바뀐 결과',
    '문 쪽으로 걸어가는 건 go, 문턱을 넘어 쏙 빠져나오면 get out', "get in은 '게린', get out은 '게라웃'으로 굴려요.", 'sOzPSPMf8TU'),
  entry('road_talk', '길거리 · 운전 표현', '도로 위 감각', 'street는 가게와 사람이 있는 거리, road는 차가 달리는 길. pull up은 와서 서기, pull over는 옆으로 빼서 서기',
    '운전석에서 보는 화면. 앞에 대면 up, 갓길로 비키면 over', "pull over는 '풀로우버', pick you up은 '피큐업'으로 이어요.", 'Jtiql9nNWEE'),
  entry('hair_safe', '스타일링 · 안전한 표현', '오해 방지', '머리 묶기 같은 매일 하는 동작을 익히고, 직역하면 큰일 나는 말은 안전한 말로 갈아 끼운다',
    '거울 앞에서 머리를 만지며 말실수 지뢰도 함께 치우는 느낌', "put my hair up은 '푸마이헤어럽'처럼 up을 살려요.", 'nueDVM2v0vE'),
];

/** 레슨에 딸린 다른 원본 영상 */
export const MORE_VIDEOS: Partial<Record<FeelingKey, string[]>> = {
  certainty: ['ENGDY8D3twc'],
  lips_loose: ['0hmE-yz3aW4', 'tgQZt0f07yk'],
  hair_safe: ['r7DnAYrOXHI'],
};

export const FEELING_MAP = Object.fromEntries(ENTRIES.map((e) => [e.key, e])) as Record<FeelingKey, FeelingEntry>;
/** 예전 버전의 key처럼 모르는 값이면 undefined */
export const getFeelingByKey = (key?: string): FeelingEntry | undefined => FEELING_MAP[key as FeelingKey];

export interface PhaseMeta {
  id: PhaseId;
  rankBadge: string;
  title: string;
  subtitle: string;
  badgeColor: string;
}

export const PHASE_META: Record<PhaseId, PhaseMeta> = {
  phase1: { id: 'phase1', rankBadge: '이등병 · 뼈대', title: 'Phase 1. 뼈대 감각', subtitle: '번역 없이 느낌으로 첫 단추 떼기', badgeColor: 'bg-amber-100 text-amber-800 border-amber-200' },
  phase2: { id: 'phase2', rankBadge: '일병·상병 · 확장', title: 'Phase 2. 확장 감각', subtitle: '길게 잇고, 상상과 거리감 입히기', badgeColor: 'bg-sky-100 text-sky-800 border-sky-200' },
  phase3: { id: 'phase3', rankBadge: '병장 · 실전 투입', title: 'Phase 3. 실전 체화', subtitle: '원어민 호흡으로 압축해 툭 내뱉기', badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
};
