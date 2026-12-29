import { afterEach, describe, expect, it, vi } from 'vitest';
import { LESSONS, lessonMission, PATH } from '../data/lessons';
import { REVIEWS, reviewMission } from '../data/reviews';
import { FEELING_MAP, FORBIDDEN_GRAMMAR_JARGON, getFeelingByKey, PHASE_META } from '../data/feelingMap';
import { askTutor, buildTutorSystemPrompt, parseTutorResponse, withoutJargon } from './aiTutor';
import { mockTutor } from './mockTutor';
import type { AppState, NoteCard } from '../types';
import { DAILY_MOVES, FRAMES, HOW_QUESTIONS, PUT_TAKE_GET } from '../data/decks';
import { DIAGNOSTICS } from '../data/diagnostics';
import { SCENES } from '../data/drama';
import { NOUNS } from '../data/nouns';
import { HGT_QUIZ, SHORTS, US_EXPRESSIONS } from '../data/shortsSeed';
import TIMES from '../data/talkTimes.json';
import { talkFor } from '../data/talks';
import { remedyFor } from '../data/weakness';
import { findMistake, findUpgrade, judge, sameVerbCore } from './coach';
import { VARIATIONS, vary } from './verbs';
import { PATTERNS, sameSentence, usesPattern } from './patterns';
import { voiceLines } from '../../scripts/voice-lines';
import { hasClip, pickVoice, voiceKey } from './speech';
import { joinTranscripts } from './useSpeech';
import { diffWords, REPEAT_PASS } from './diff';
import { dueCards, dueLabel, reviewCard } from './srs';
import { addWeak, countSentence, countWarmup, currentStreak, easeWeak, finishLesson, initialState, mergeStates, topWeak, warmupItems, withDefaults } from './storage';

const lessonOf = (day: number) => LESSONS.find((l) => l.day === day)!;
const match = (day: number) => PATTERNS[lessonOf(day).feelingKey];
const line = { en: 'a', ko: 'b' };
const ask = (day: number, text: string) => {
  const lesson = lessonOf(day);
  return mockTutor({ user_transcript: text, target_pattern: lesson.target_pattern, feeling_key: lesson.feelingKey, scenario: '', mission_count: 0 }, lessonMission(lesson).patterns, () => line);
};
const EACH = LESSONS.map((l) => [l.day, l] as const);

describe('커리큘럼', () => {
  it('Day 1~32가 빠짐없이 있고 감각이 겹치지 않는다', () => {
    expect(LESSONS.map((l) => l.day)).toEqual(Array.from({ length: 32 }, (_, i) => i + 1));
    expect(new Set(LESSONS.map((l) => l.feelingKey)).size).toBe(32);
    expect(new Set(PATH.map((l) => l.day)).size).toBe(32);
    const ids = LESSONS.flatMap((l) => l.drills.map((d) => d.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
  it.each(EACH)('Day %i 예문과 정답은 패턴에 맞고 교정되지 않으며, 그대로 말하면 통과한다', (day, l) => {
    for (const s of [...l.briefing.examples.map((e) => e.en), ...l.drills.map((d) => d.target_en)]) expect.soft(usesPattern(s, match(day)), s).toBe(true);
    for (const s of [...l.briefing.examples.map((e) => e.en), ...l.drills.flatMap((d) => [d.target_en, d.native_alt]), l.roleplay.starter_message, ...l.roleplay.mock_replies.map((r) => r.en)])
      expect.soft(findMistake(s, l.feelingKey), s).toBeNull();
    for (const d of l.drills) for (const s of [d.target_en, d.native_alt]) expect.soft(judge(s, d, l.feelingKey).pass, s).toBe(true);
  });
  it.each(EACH)('Day %i 한글 칸에는 영어가 없고(소리만 듣기), 예문은 드릴 정답과 다르다', (_day, l) => {
    for (const d of l.drills) for (const field of ['ko_prompt', 'feeling_cue', 'hint'] as const) {
      expect(d[field]).toBeTruthy();
      expect.soft(d[field]).not.toMatch(/[A-Za-z]/);
    }
    for (const e of l.briefing.examples) expect(l.drills.some((d) => sameSentence(d.target_en, e.en))).toBe(false);
    expect(l.briefing.youtube_clip_url).toMatch(/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/);
    expect(l.roleplay.mock_replies).toHaveLength(3);
  });
});

describe('훈련 자료', () => {
  it('요청한 개수대로 있고, 교정에 걸리는 문장이 없다', () => {
    expect([DAILY_MOVES, PUT_TAKE_GET, HOW_QUESTIONS, HGT_QUIZ.items, SHORTS].map((d) => d.length)).toEqual([78, 48, 50, 12, 8]);
    expect(US_EXPRESSIONS.map((s) => s.items.length)).toEqual([10, 10, 10, 10, 10]);
    expect(NOUNS.length).toBeGreaterThanOrEqual(20);
    const all = [...PUT_TAKE_GET, ...HOW_QUESTIONS, ...HGT_QUIZ.items, ...US_EXPRESSIONS.flatMap((s) => s.items), ...SHORTS.flatMap((s) => s.lines), ...NOUNS, ...SCENES.flatMap((s) => s.lines),
      ...DAILY_MOVES.flatMap((m) => [{ en: `I'm gonna ${m.en}.` }, { en: `Can you ${m.en}?` }])].map((l) => l.en);
    for (const s of all) if (s !== 'I need...') expect.soft(findMistake(s), s).toBeNull();
    for (const deck of [DAILY_MOVES, PUT_TAKE_GET, HOW_QUESTIONS]) expect(new Set(deck.map((d) => d.en)).size).toBe(deck.length);
  });
  it('변주 뼈대마다 여섯 모양이 맞게 나온다', () => {
    expect(VARIATIONS.map((v) => vary('she', 'want', 'to eat ramen', v))).toEqual([
      'She wants to eat ramen.', "She doesn't want to eat ramen.", 'Does she want to eat ramen?', 'She wanted to eat ramen.', "She didn't want to eat ramen.", 'Did she want to eat ramen?',
    ]);
    for (const f of FRAMES) {
      expect(f.ko).toHaveLength(6);
      for (const v of VARIATIONS) expect.soft(findMistake(vary(f.who, f.verb, f.rest, v)), v).toBeNull();
    }
  });
  it('자가진단은 8세트이고, 문장마다 교정에 안 걸리며 짝끼리 구별된다', () => {
    expect(DIAGNOSTICS.map((d) => [d.sides.length, d.items.length, d.stages.length])).toEqual([[4, 16, 4], ...Array(7).fill([2, 10, 3])]);
    for (const d of DIAGNOSTICS) {
      for (const i of d.items) {
        expect.soft(findMistake(i.en), i.en).toBeNull();
        expect.soft(sameVerbCore(i.en, i.en), i.en).toBe(true);
        for (const o of d.items) if (o.id.slice(0, 5) === i.id.slice(0, 5) && o !== i) expect.soft(sameVerbCore(o.en, i.en), `${o.en} / ${i.en}`).toBe(false);
      }
    }
  });
  it('동사 집중 채점은 관사와 to만 봐준다', () => {
    expect(sameVerbCore('I have go home', 'I have to go home')).toBe(true);
    expect(sameVerbCore('David took bus', 'David took the bus')).toBe(true);
    expect(sameVerbCore('Are you go there', 'Are you going there')).toBe(false);
    expect(sameVerbCore('Sarah eat pizza on Fridays', 'Sarah eats pizza on Fridays')).toBe(false);
  });
});

describe('체험 모드 교정', () => {
  it.each([
    // A: 동사 두 마리, 쫄병, 상상 채널
    [1, 'I want eat pizza', 'I want to eat pizza', 'one_verb'],
    [1, 'I am go home', 'I am going home', 'one_verb'],
    [2, 'Are you know him?', 'Do you know him?', 'do_helper'],
    [2, 'I am not like spicy food', "I don't like spicy food", 'do_helper'],
    [2, 'He not like coffee', "He doesn't like coffee", 'do_helper'],
    [2, 'She does likes me', 'She does like me', 'do_helper'],
    [18, 'I would have went home', 'I would have gone home', 'would_have'],
    // B
    [4, 'I late', "I'm late", 'state_now'],
    [5, 'I worry you', 'I worry about you', 'direct_touch'],
    [5, 'He knocked the door', 'He knocked on the door', 'direct_touch'],
    [5, 'I live Seoul', 'I live in Seoul', 'direct_touch'],
    [7, 'I made him to go', 'I made him go', 'to_or_now'],
    [7, 'I want you go', 'I want you to go', 'to_or_now'],
    [12, 'I need a bread', 'I need some bread', 'same_stuff'],
    [12, 'I need some advices', 'I need some advice', 'same_stuff'],
    [12, 'We bought furnitures', 'We bought some furniture', 'same_stuff'],
    // C, D
    [5, 'This train is to Busan', 'This train is for Busan', 'direct_touch'],
    [32, "I'm so hard", "It's so hard", 'hair_safe'],
    [32, "I'm so wet", "I'm soaked", 'hair_safe'],
    [32, 'I slept with my friend', 'I shared a room with my friend', 'hair_safe'],
    [32, 'I like dog', 'I like dogs', 'hair_safe'],
    [32, 'Can you speak English?', 'Do you speak English?', 'hair_safe'],
    [3, 'Do you wait?', 'Are you waiting?', 'be_state'],
  ])('Day %i: %s → %s', (day, input, output, key) => {
    expect(ask(day, input)).toMatchObject({ is_correct: false, corrected: output, feeling_key: key, user_original: input });
  });
  it.each([
    [23, 'I will meet my friend tomorrow', "I'm meeting my friend tomorrow", 'certainty'],
    [25, 'I finished', "I've finished", 'have_been'],
    [29, 'We fought seriously', 'We had a serious fight', 'done_noun'],
    [29, "Let's talk quickly", "Let's have a quick talk", 'done_noun'],
    [29, "I'll look at it", "I'll take a look", 'done_noun'],
    [29, 'Sit down', 'Have a seat', 'done_noun'],
    [29, 'Try it', 'Give it a try', 'done_noun'],
    [30, 'Go in the car', 'Get in the car', 'get_in_out'],
    [30, 'Go out of my room', 'Get out of my room', 'get_in_out'],
  ])('Day %i 틀리진 않지만 더 나은 말: %s → %s', (day, input, output, key) => {
    expect(ask(day, input)).toMatchObject({ is_correct: true, error_type: 'nuance', native_upgrade: output, feeling_key: key });
  });
  it.each(['I finished it yesterday', 'I will help you', 'I like dogs and cats', 'It is hard', 'I sat down', 'Do you wait here every day?', 'He is hard to find', 'I have a hot dog', 'What time do you go to bed?', 'The water is hot', "I'm not like other people", "It's not like that",
    'I was late yesterday', 'I need to talk to you', 'She makes me happy', 'I am worried about you', 'He is used to it', 'I stopped smoking', 'Did you see that?', 'I have a cold', 'I love hot weather', 'My friend slept on the sofa'])(
    '맞는 말은 고치지 않는다: %s', (s) => expect(findMistake(s)).toBeNull());
  it('F/P 오인식은 틀렸다고 하지 않는다', () => expect(ask(27, 'I am pine')).toMatchObject({ is_correct: true, error_type: 'stt_likely' }));
  it('소리 팁에는 늘 강세가 들어간다', () => expect(ask(1, 'I want to go home').speaking_tip).toContain('강세는'));
});

describe('드릴 채점', () => {
  const [, spicy, called] = [0, lessonOf(2).drills[0], lessonOf(2).drills[2]];
  it.each([["I don't like spicy food", true], ["I don't like really spicy food", true], ["I'm not like spicy food", false], ['I like spicy food', false], ["I didn't like spicy food", false]])('%s → %s', (s, ok) => expect(judge(s, spicy, 'do_helper').pass).toBe(ok));
  it('쫄병 뒤 과거형은 이유와 함께 막는다', () => {
    const r = judge("She didn't called", called, 'do_helper');
    expect(r).toMatchObject({ pass: false, mistake: { key: 'do_helper' } });
  });
});

describe('보스전', () => {
  it.each(REVIEWS.map((r) => [r.id, r] as const))('%s: 예문은 자기 패턴으로 인식되고 교정되지 않으며, 유도 대사가 있다', (_id, review) => {
    const m = reviewMission(review);
    expect(m.patterns).toHaveLength(7);
    for (const p of m.patterns) {
      expect.soft(usesPattern(p.sample, p.match), p.sample).toBe(true);
      expect.soft(findMistake(p.sample), p.sample).toBeNull();
      expect.soft(findUpgrade(p.sample), p.sample).toBeNull();
      const others = m.patterns.filter((q) => q !== p).map((q) => q.key);
      expect(m.mockReply(0, others).en).not.toBe('Tell me more!');
      expect(m.nudge?.(0, others)?.pattern).toBe(p.pattern);
      expect(LESSONS.find((l) => l.feelingKey === p.key)!.phaseId <= review.phaseId).toBe(true);
    }
  });
});

describe('워밍업과 약점', () => {
  it('최근 10세션 안에서만, 덜 나온 문장부터 5개', () => {
    let s = initialState;
    for (const l of LESSONS.slice(0, 12)) s = finishLesson(s, l);
    expect(s.history).toEqual([3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    const seen = new Set<string>();
    for (let round = 0; round < 6; round++) {
      const items = warmupItems(s, LESSONS);
      expect(items).toHaveLength(5);
      for (const i of items) { expect(seen.has(i.drill.id)).toBe(false); seen.add(i.drill.id); s = countWarmup(s, i.drill.id); }
    }
    expect(warmupItems(initialState, LESSONS)).toEqual([]);
  });
  it('두 번 넘게 틀린 것만 약점이 되고, 훈련하면 줄어든다', () => {
    let s = addWeak(initialState, ['past', 'past', 'past', 'third', 'have_been', 'have_been']);
    expect(topWeak(s)).toEqual(['past', 'have_been']);
    s = easeWeak(s, 'past');
    expect(topWeak(s)).toEqual(['have_been']);
    for (const k of ['third', 'past', ...LESSONS.map((l) => l.feelingKey)] as const) expect(remedyFor(k)?.label).toBeTruthy();
  });
});

it('레슨마다 감각 정보가 맞게 연결돼 있다', () => {
  for (const l of LESSONS) {
    expect(getFeelingByKey(l.feelingKey)).toMatchObject({ key: l.feelingKey, pattern: l.target_pattern });
    expect(PHASE_META[l.phaseId].title).toBe(l.phase);
  }
});

describe('문법 용어 금지', () => {
  it('AI 지침에 감각 사전과 금지어가 들어 있다', () => {
    const prompt = buildTutorSystemPrompt();
    for (const f of Object.values(FEELING_MAP)) expect(prompt).toContain(f.coreFeeling);
    for (const word of FORBIDDEN_GRAMMAR_JARGON) expect(prompt).toContain(word);
  });
  it('앱의 모든 문구에 금지어가 없다', () => {
    const files = import.meta.glob(['/src/**/*.{ts,tsx,json}', '!/src/data/feelingMap.ts', '!/src/**/*.test.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
    expect(Object.keys(files).length).toBeGreaterThan(20);
    for (const [name, text] of Object.entries(files))
      for (const word of FORBIDDEN_GRAMMAR_JARGON) expect(text.includes(word), `${name}: ${word}`).toBe(false);
    expect(JSON.stringify(FEELING_MAP)).not.toMatch(new RegExp(FORBIDDEN_GRAMMAR_JARGON.join('|')));
  });
  it('AI가 쓰면 그 문장만 빼고, 남는 게 없으면 감각 설명으로 바꾼다', () => {
    expect(withoutJargon('이건 현재 완료예요. 영수증을 쥔 느낌이에요!')).toBe('영수증을 쥔 느낌이에요!');
    const { patterns } = lessonMission(lessonOf(17));
    const base = mockTutor({ user_transcript: 'I would go', target_pattern: '', scenario: '', mission_count: 0 }, patterns, () => ({ en: 'a', ko: 'b' }));
    expect(parseTutorResponse({ ...base, korean_explanation: '가정법이에요.' }, 'x', patterns).korean_explanation).toContain('상상 채널');
  });
});

describe('불꽃', () => {
  it('이어지면 늘고, 하루 빠지면 끊긴다', () => {
    let s = countSentence(initialState, new Date(2026, 1, 28, 23));
    s = countSentence(s, new Date(2026, 1, 28, 23));
    expect(s).toMatchObject({ streak: { count: 1 }, today: { count: 2 } });
    s = countSentence(s, new Date(2026, 2, 1, 1));
    expect(s).toMatchObject({ streak: { count: 2 }, today: { count: 1 } });
    expect(currentStreak(s, new Date(2026, 2, 3))).toBe(0);
    expect(countSentence(s, new Date(2026, 2, 3)).streak.count).toBe(1);
  });
});

describe('Claude API 연동', () => {
  afterEach(() => vi.unstubAllGlobals());
  const lesson = LESSONS[0];
  const req = { user_transcript: 'I want to go', target_pattern: 'x', scenario: 's', mission_count: 1 };
  const opts = { apiKey: 'sk-ant-k', recent: [], missionGoal: 3, patterns: lessonMission(lesson).patterns, mockReply: () => line };
  const reply = { ...mockTutor(req, opts.patterns, opts.mockReply), tutor_reply: 'from ai' };

  const stub = (status: number, content: string, stop = 'end_turn') =>
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ type: 'message', role: 'assistant', stop_reason: stop, content: [{ type: 'text', text: content }] }), { status, headers: { 'content-type': 'application/json' } })));

  it('정상 응답을 그대로 쓴다', async () => {
    stub(200, JSON.stringify(reply));
    expect(await askTutor(req, opts)).toEqual({ response: reply });
  });
  it.each([[401, '{}', 'API 키'], [429, '{}', '한도'], [200, '{"is_correct":true}', '형식'], [200, 'oops', '형식'], [400, '{}', '크레딧'], [500, '{}', '500']])(
    '%i / %s 이면 체험 모드로 대체한다',
    async (status, content, message) => {
      stub(status, content);
      const r = await askTutor(req, opts);
      expect(r.fallbackReason).toContain(message);
      expect(r.response.tutor_reply).toBe(line.en);
    },
  );
});

it('인식 조각이 겹쳐 와도 한 문장으로 합친다', () => {
  expect(joinTranscripts(["I've", "I've already", "I've already seen it"])).toBe("I've already seen it");
  expect(joinTranscripts([' I have never', ' been  there '])).toBe('I have never been there');
  expect(joinTranscripts([])).toBe('');
});

it('두 기기의 기록을 합친다', () => {
  const mine = { ...initialState, completedDays: [2], streak: { count: 1, lastDate: '2026-03-02' } };
  const theirs = { ...initialState, completedDays: [1, 2], streak: { count: 5, lastDate: '2026-03-02' }, today: { date: '2026-03-02', count: 3 } };
  expect(mergeStates(mine, theirs)).toMatchObject({ completedDays: [1, 2], streak: { count: 5 }, today: { count: 3 } });
});


describe('단어 비교', () => {
  const ops = (said: string, target: string) => diffWords(said, target).ops.filter((o) => o.type !== 'same').map((o) => `${o.type}:${o.text}`);
  it('줄임말, 숫자, 대소문자, 문장부호 차이는 같은 말로 본다', () => {
    expect(ops('i have already seen it', "I've already seen it.")).toEqual([]);
    expect(ops('I am gonna meet him at 6', "I'm going to meet him at six.")).toEqual([]);
    expect(ops('I cannot go, I will not', "I can't go. I won't")).toEqual([]);
  });
  it('빠진 말과 다르게 한 말을 가려낸다', () => {
    expect(ops('I already saw it', "I've already seen it.")).toEqual(["missing:'ve", 'extra:saw', 'missing:seen']);
    expect(ops('', 'Hello there')).toEqual(['missing:Hello', 'missing:there']);
  });
  it('따라 말하기는 한 단어쯤 틀려도 통과한다', () => {
    expect(diffWords("I've never eat there before", "I've never eaten there before").score).toBeGreaterThanOrEqual(REPEAT_PASS);
    expect(diffWords('I went home', "I've never eaten there before").score).toBeLessThan(REPEAT_PASS);
  });
});

describe('간격 반복', () => {
  const night = new Date(2026, 2, 1, 22).getTime();
  const card = { ...mockTutor({ user_transcript: 'x', target_pattern: '', scenario: '', mission_count: 0 }, lessonMission(LESSONS[0]).patterns, () => ({ en: '', ko: '' })), id: 'a', source: '', target_pattern: '', createdAt: night, reviewStage: 0, nextReviewAt: night } as NoteCard;
  it('기억나면 1일, 3일, 7일 뒤, 헷갈리면 바로 다시', () => {
    let c = card;
    let now = night;
    expect(dueCards([c], now)).toHaveLength(1);
    for (const [stage, days] of [[1, 1], [2, 3], [3, 7], [3, 7]]) {
      c = reviewCard(c, true, now);
      expect(c.reviewStage).toBe(stage);
      expect(c.nextReviewAt).toBe(new Date(new Date(now).getFullYear(), new Date(now).getMonth(), new Date(now).getDate() + days).getTime());
      expect(dueCards([c], now)).toHaveLength(0);
      expect(dueLabel(c, now)).toBe(days === 1 ? '내일 복습' : `${days}일 뒤 복습`);
      now = c.nextReviewAt;
      expect(dueCards([c], now)).toHaveLength(1);
    }
    expect(reviewCard(c, false, now)).toMatchObject({ reviewStage: 0, nextReviewAt: now });
  });
});

it('구버전 저장 데이터를 보정한다', () => {
  const old = { completedDays: [1], passedReviews: ['review-week1-casual'], resume: { day: 2, step: 'drill', drill: 1 }, streak: { count: 4, lastDate: '2026-01-01' }, cards: [{ id: 'a', user_original: 'x', native_upgrade: 'y', createdAt: 5 }, null, {}], settings: { quiet: true } } as unknown as Partial<AppState>;
  const s = withDefaults(old);
  expect(s).toMatchObject({ completedDays: [], passedReviews: [], resume: null, streak: { count: 4 } });
  expect(withDefaults({ ...s, completedDays: [3] }).completedDays).toEqual([3]);
  expect(s.cards).toHaveLength(1);
  expect(s.cards[0]).toMatchObject({ reviewStage: 0, nextReviewAt: 5, matched_patterns: [] });
  expect(s.settings).toMatchObject({ quiet: true, handsFree: true, dailyGoal: 20, dark: false });
  expect(withDefaults(null)).toEqual(initialState);
  expect(withDefaults({ cards: 'broken', completedDays: null } as unknown as Partial<AppState>)).toEqual(initialState);
});

it('matched_patterns: 아는 key만 받고, 없는 옛 응답도 읽는다', () => {
  const { patterns } = reviewMission(REVIEWS[0]);
  const base = mockTutor({ user_transcript: 'I want to go but I have to work', target_pattern: '', scenario: '', mission_count: 0 }, patterns, () => line);
  expect(base.matched_patterns).toEqual(expect.arrayContaining(['one_verb', 'have_own']));
  expect(parseTutorResponse({ ...base, pattern_used: false, matched_patterns: ['have_own', 'hack'], feeling_key: 'hack' }, 'x', patterns)).toMatchObject({ matched_patterns: ['have_own'], pattern_used: true, feeling_key: undefined });
  const { matched_patterns: _old, ...legacy } = base;
  expect(parseTutorResponse(legacy, 'x', patterns).matched_patterns).toEqual([]);
  expect(parseTutorResponse(legacy, 'x', lessonMission(LESSONS[0]).patterns).matched_patterns).toEqual(['one_verb']);
});

describe('발음', () => {
  it('교재 문장은 빠짐없이 음성이 있다 (실패하면 README의 "음성 다시 만들기")', () => {
    expect(voiceLines().flat().filter((text) => !hasClip(text))).toEqual([]);
  });
  it('문장부호는 무시하되 물음표는 구별한다', () => {
    expect(voiceKey('Okay. So, I’m READY!')).toBe("okay so i'm ready");
    expect(voiceKey('You drive?')).not.toBe(voiceKey('You drive.'));
    expect(voiceKey('Same here. Did you eat?')).toBe('same here did you eat?');
  });
  it('로봇 음성은 피하고 고품질 음성부터 고른다', () => {
    const v = (...names: string[]) => names.map((name) => ({ name, lang: 'en-US' }));
    expect(pickVoice(v('Albert', 'Samantha', 'Ava (Premium)'))?.name).toBe('Ava (Premium)');
    expect(pickVoice(v('Albert', 'Fred', 'Samantha'))?.name).toBe('Samantha');
    expect(pickVoice(v('Albert', 'Zarvox'))).toBeUndefined();
  });
  it.each(EACH)('Day %i 말 강의가 갖춰져 있다', (day) => {
    const lines = talkFor(day);
    const { starts, seconds } = (TIMES as Record<string, { starts: number[]; seconds: number }>)[day];
    expect(starts).toHaveLength(lines.length);
    expect(seconds).toBeLessThan(40);
    expect(lines.filter((l) => l.ko).length).toBeGreaterThanOrEqual(2);
    for (const l of lines) {
      if (l.ko) expect(findMistake(l.text), l.text).toBeNull();
      else expect(l.say).not.toMatch(/[A-Za-z0-9{}|]/); // 한국어 목소리는 한글만 정확히 읽습니다
      for (const word of FORBIDDEN_GRAMMAR_JARGON) expect(l.text).not.toContain(word);
    }
  });
});
