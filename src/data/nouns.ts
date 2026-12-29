/** 셀까 말까: 잘라도 성질이 같으면 안 세고(counted: false), 하나하나 다르면 센다(true) */
export interface NounCard { id: string; word: string; ko: string; counted: boolean; why: string; en: string; exampleKo: string }
const n = (word: string, ko: string, counted: boolean, why: string, en: string, exampleKo: string): NounCard => ({ id: `${word}-${ko}`, word, ko, counted, why, en, exampleKo });

export const NOUNS: NounCard[] = [
  n('bread', '빵', false, '뜯어도 뜯어도 똑같은 빵이에요. some을 붙여요.', 'I want some bread.', '나 빵 좀 먹고 싶어.'),
  n('sandwich', '샌드위치', true, '반으로 가르면 반쪽짜리가 돼요. 그래서 하나씩 세요.', 'I made a sandwich.', '나 샌드위치 하나 만들었어.'),
  n('paper', '종이', false, '찢어도 똑같이 종이예요. 재료라서 안 세요.', 'I need some paper.', '나 종이 좀 필요해.'),
  n('paper', '과제·리포트', true, '글 한 편은 자르면 완성본이 아니에요. 하나씩 세요.', 'I wrote a paper last night.', '나 어젯밤에 리포트 하나 썼어.'),
  n('glass', '유리', false, '깨져도 조각마다 똑같은 유리예요.', "There's some glass on the floor.", '바닥에 유리 조각이 좀 있어.'),
  n('glass', '유리컵', true, '컵은 깨지면 더는 컵이 아니에요. 하나씩 세요.', 'Can I have a glass?', '컵 하나 주실래요?'),
  n('advice', '조언', false, '나눠도 전부 조언이에요. s도 a도 안 붙어요.', 'Can you give me some advice?', '조언 좀 해 줄래?'),
  n('furniture', '가구', false, '침대도 의자도 한데 묶은 이름이라 안 세요.', 'We need some furniture.', '우리 가구 좀 필요해.'),
  n('chair', '의자', true, '의자 하나하나는 모양이 딱 있어요.', 'I bought two chairs.', '나 의자 두 개 샀어.'),
  n('luggage', '짐', false, '캐리어든 상자든 뭉뚱그린 짐이에요.', 'I have a lot of luggage.', '나 짐이 많아.'),
  n('suitcase', '여행 가방', true, '가방 하나하나는 셀 수 있어요.', 'I packed a suitcase.', '나 여행 가방 하나 쌌어.'),
  n('fruit', '과일 (통틀어서)', false, '종류를 안 따지고 먹을거리로 통틀어 말하면 안 세요.', 'You should eat some fruit.', '너 과일 좀 먹어야 돼.'),
  n('apple', '사과', true, '사과 한 알은 모양이 분명해요.', 'I eat an apple every day.', '나 매일 사과 하나 먹어.'),
  n('school', '학교 (배우러 가는 활동)', false, '건물이 아니라 활동이면 아무것도 안 붙여요.', 'She goes to school by bus.', '걔는 버스 타고 학교 가.'),
  n('school', '학교 (건물 하나)', true, '건물 한 채로 보면 하나씩 세요.', "There's a school near my house.", '우리 집 근처에 학교가 하나 있어.'),
  n('information', '정보', false, '쪼개도 정보예요. 덩어리째 말해요.', 'I found some information online.', '나 인터넷에서 정보 좀 찾았어.'),
  n('homework', '숙제', false, '한 장이든 열 장이든 뭉뚱그린 숙제예요.', 'I have some homework.', '나 숙제가 좀 있어.'),
  n('coin', '동전', true, '동전은 한 닢씩 손에 잡혀요.', 'I found a coin.', '나 동전 하나 주웠어.'),
  n('money', '돈', false, '돈 자체는 안 세고 금액을 세요.', 'I need some money.', '나 돈이 좀 필요해.'),
  n('water', '물', false, '부어도 나눠도 물이에요.', 'Drink some water.', '물 좀 마셔.'),
  n('song', '노래', true, '한 곡은 자르면 완성된 노래가 아니에요.', 'I wrote a song.', '나 노래 한 곡 썼어.'),
  n('music', '음악', false, '흐르는 소리 전체라서 안 세요.', "Let's play some music.", '음악 좀 틀자.'),
];
