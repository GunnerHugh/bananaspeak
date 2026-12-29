import type { Line } from '../types';

/** 한 줄에 "한글|영어" 하나 */
const deck = (rows: string): Line[] => rows.trim().split('\n').map((row) => { const [ko, en] = row.trim().split('|'); return { ko, en }; });

/** 2초 변주의 뼈대 문장. ko는 긍정·부정·질문·과거·과거부정·과거질문 순서 */
export const FRAMES: { who: string; verb: string; rest: string; ko: string[] }[] = [
  { who: 'she', verb: 'want', rest: 'to eat ramen', ko: ['걔는 라면 먹고 싶어 해', '걔는 라면 먹기 싫어해', '걔 라면 먹고 싶어 해?', '걔는 라면 먹고 싶어 했어', '걔는 라면 먹고 싶어 하지 않았어', '걔 라면 먹고 싶어 했어?'] },
  { who: 'he', verb: 'have', rest: 'to work late', ko: ['걔는 늦게까지 일해야 돼', '걔는 늦게까지 일 안 해도 돼', '걔 늦게까지 일해야 돼?', '걔는 늦게까지 일해야 했어', '걔는 늦게까지 일 안 해도 됐어', '걔 늦게까지 일해야 했어?'] },
  { who: 'you', verb: 'like', rest: 'this song', ko: ['넌 이 노래 좋아해', '넌 이 노래 안 좋아해', '너 이 노래 좋아해?', '넌 이 노래 좋아했어', '넌 이 노래 안 좋아했어', '너 이 노래 좋아했어?'] },
  { who: 'they', verb: 'take', rest: 'the bus', ko: ['걔네는 버스 타', '걔네는 버스 안 타', '걔네 버스 타?', '걔네는 버스 탔어', '걔네는 버스 안 탔어', '걔네 버스 탔어?'] },
  { who: 'he', verb: 'go', rest: 'to the gym', ko: ['걔는 헬스장 가', '걔는 헬스장 안 가', '걔 헬스장 가?', '걔는 헬스장 갔어', '걔는 헬스장 안 갔어', '걔 헬스장 갔어?'] },
  { who: 'she', verb: 'know', rest: 'the answer', ko: ['걔는 답을 알아', '걔는 답을 몰라', '걔 답 알아?', '걔는 답을 알았어', '걔는 답을 몰랐어', '걔 답 알았어?'] },
];

/** 하루 동작 78개. 앞에 I'm gonna 또는 Can you를 붙입니다. */
export const DAILY_MOVES = deck(`
일어나다|get up
침대 정리하다|make the bed
커튼 열다|open the curtains
창문 닫다|close the window
불 켜다|turn on the light
불 끄다|turn off the light
세수하다|wash my face
이 닦다|brush my teeth
샤워하다|take a shower
머리 말리다|dry my hair
머리 빗다|brush my hair
면도하다|shave
화장하다|put on makeup
로션 바르다|put on lotion
옷 입다|get dressed
옷 갈아입다|change my clothes
양말 신다|put on my socks
신발 신다|put on my shoes
신발 끈 묶다|tie my shoes
거울 보다|look in the mirror
아침 만들다|make breakfast
물 끓이다|boil some water
커피 내리다|make some coffee
계란 부치다|fry an egg
빵 굽다|toast some bread
채소 썰다|chop the vegetables
밥 하다|make some rice
상 차리다|set the table
물 따르다|pour some water
간 보다|taste the soup
음식 데우다|heat up the food
밥 먹다|have a meal
식탁 치우다|clear the table
설거지하다|do the dishes
그릇 말리다|dry the dishes
식탁 닦다|wipe the table
남은 음식 넣어 두다|put away the leftovers
쓰레기 버리다|take out the trash
분리수거하다|sort the recycling
청소기 돌리다|vacuum the floor
바닥 쓸다|sweep the floor
바닥 닦다|mop the floor
먼지 털다|dust the shelf
방 치우다|clean up the room
빨래 돌리다|do the laundry
빨래 널다|hang up the laundry
빨래 개다|fold the laundry
다림질하다|iron a shirt
화분에 물 주다|water the plants
강아지 밥 주다|feed the dog
강아지 산책시키다|walk the dog
문 잠그다|lock the door
문 열어 주다|get the door
엘리베이터 부르다|call the elevator
버스 타다|take the bus
택시 부르다|call a taxi
주차하다|park the car
기름 넣다|get some gas
장 보다|go grocery shopping
줄 서다|wait in line
돈 내다|pay the bill
택배 받다|pick up a package
편지 부치다|mail a letter
전화하다|make a call
문자 보내다|send a text
이메일 확인하다|check my email
폰 충전하다|charge my phone
사진 찍다|take a picture
노트북 켜다|turn on my laptop
서류 출력하다|print the file
메모하다|take some notes
회의 잡다|set up a meeting
운동하다|work out
스트레칭하다|do some stretches
산책하다|take a walk
음악 틀다|play some music
알람 맞추다|set an alarm
자러 가다|go to bed`);

/** 손으로 바로 옮기기(put/take)와 애써서 바꾸기(get) 48개 */
export const PUT_TAKE_GET = deck(`
재킷 입어|Put on your jacket.
재킷 벗어|Take off your jacket.
이 재킷이 안 벗겨져|I can't get this jacket off.
안경 써|Put on your glasses.
안경 벗어|Take off your glasses.
반지 껴|Put on the ring.
반지 빼|Take off the ring.
반지가 안 빠져|I can't get the ring off.
뚜껑 덮어|Put the lid on.
뚜껑 열어|Take the lid off.
뚜껑이 안 열려|I can't get the lid off.
책 가방에 넣어|Put the book in the bag.
책 가방에서 꺼내|Take the book out of the bag.
가방에 책이 안 들어가|I can't get the book in the bag.
열쇠 주머니에 넣어|Put the key in your pocket.
열쇠 꺼내|Take out the key.
열쇠가 안 빠져|I can't get the key out.
폰 치워|Put away your phone.
접시 치워 둬|Put away the plates.
그림 벽에 걸어|Put up the picture.
그림 내려|Take down the picture.
그림을 겨우 내렸어|I got the picture down.
상자 내려놔|Put the box down.
상자 위로 올려|Put the box up there.
상자를 겨우 위로 올렸어|I got the box up there.
제자리에 돌려놔|Put it back.
반품했어|I took it back.
돌려받았어|I got it back.
쓰레기 내다 버려|Take out the trash.
얼룩이 안 빠져|I can't get the stain out.
얼룩 뺐어|I got the stain out.
불 꺼 (화재)|Put out the fire.
스티커 붙여|Put the sticker on.
스티커 떼|Take the sticker off.
스티커가 안 떨어져|I can't get the sticker off.
조각들 맞춰|Put the pieces together.
분해해|Take it apart.
우리 한번 모이자|Let's get together.
일정 미루자|Let's put it off.
하루 쉬어|Take a day off.
일 끝나고 나왔어|I got off work.
줄 서|Get in line.
문으로 소파가 안 들어가|I can't get the sofa through the door.
드디어 통과시켰어|I finally got it through.
감기 이겨 냈어|I got over my cold.
오래된 옷 처분했어|I got rid of my old clothes.
아기 재웠어|I got the baby to sleep.
아기 침대에 눕혔어|I put the baby to bed.`);

/** How 하나로 묻는 질문 50개 */
export const HOW_QUESTIONS = deck(`
어떻게 지내?|How are you?
엄마는 어떠셔?|How is your mom?
새 직장 어때?|How is your new job?
날씨 어때?|How is the weather?
음식 어때?|How is the food?
주말 어땠어?|How was your weekend?
영화 어땠어?|How was the movie?
여행 어땠어?|How was your trip?
시험 어땠어?|How was the test?
비행 어땠어?|How was your flight?
부모님은 어떠셨어?|How were your parents?
가격은 어땠어?|How were the prices?
이거 얼마예요?|How much is this?
저것들 얼마예요?|How much are those?
얼마 냈어?|How much did you pay?
얼마 필요해?|How much do you need?
시간 얼마나 있어?|How much time do you have?
너 몇 살이야?|How old are you?
강아지 몇 살이야?|How old is your dog?
이 건물 얼마나 됐어?|How old is this building?
얼마나 멀어?|How far is it?
역이 얼마나 멀어?|How far is the station?
얼마나 멀리 뛰었어?|How far did you run?
얼마나 걸려?|How long does it take?
얼마나 기다렸어?|How long did you wait?
여기 산 지 얼마나 됐어?|How long have you lived here?
둘이 알고 지낸 지 얼마나 됐어?|How long have you known each other?
줄 얼마나 길어?|How long is the line?
기분 어때? (아플 때)|How are you feeling?
다들 어떻게 하고 있어?|How is everyone doing?
요즘 어떻게 지내?|How are you doing these days?
잘 버티고 있어?|How are you holding up?
프로젝트 어떻게 돼 가?|How is the project going?
집에 어떻게 갈 거야?|How are you gonna get home?
그거 어떻게 고칠 거야?|How are you gonna fix it?
걔한테 어떻게 말할 거야?|How are you gonna tell him?
돈 어떻게 낼 거야?|How are you gonna pay?
거기 어떻게 가려고 했어?|How were you gonna get there?
그걸 어떻게 숨기려고 했어?|How were you gonna hide it?
얼마나 자주 운동해?|How often do you work out?
얼마나 자주 만나?|How often do you meet?
몇 명 왔어?|How many people came?
커피 몇 잔 마셨어?|How many coffees did you have?
얼마나 빨리 올 수 있어?|How soon can you come?
얼마나 커?|How big is it?
키가 얼마야?|How tall are you?
얼마나 어려웠어?|How hard was it?
그거 어떻게 알았어?|How did you know that?
둘이 어떻게 만났어?|How did you two meet?
이거 영어로 어떻게 말해?|How do you say this in English?`);
