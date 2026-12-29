import { afterEach, describe, expect, it, vi } from 'vitest';
import { LESSONS, lessonMission } from '../data/lessons';
import { REVIEWS, reviewMission } from '../data/reviews';
import { askTutor, parseTutorResponse } from './aiTutor';
import { mockTutor } from './mockTutor';
import type { AppState, NoteCard } from '../types';
import { usesPattern } from './patterns';
import { joinTranscripts } from './useSpeech';
import { diffWords, REPEAT_PASS } from './diff';
import { dueCards, dueLabel, reviewCard } from './srs';
import { countSentence, currentStreak, initialState, mergeStates, withDefaults } from './storage';
import { toEmbedUrl } from './youtube';

const ask = (day: number, text: string) => {
  const lesson = LESSONS[day - 1];
  return mockTutor({ user_transcript: text, target_pattern: lesson.target_pattern, scenario: '', mission_count: 0 }, lessonMission(lesson).patterns, () => lesson.mockReplies[0]);
};

describe('패턴 판별', () => {
  it.each(LESSONS.map((l) => [l.day, l] as const))('Day %i 예문과 모범 문장은 모두 통과하고 교정되지 않는다', (day, l) => {
    for (const s of [...l.briefing.examples.map((e) => e.en), ...l.drills.map((d) => d.target_en)]) {
      expect(usesPattern(s, l.match), s).toBe(true);
      expect(ask(day, s).is_correct, s).toBe(true);
    }
  });
  it.each([
    [1, 'I have a red car'], [1, 'I went to Japan'], [1, 'I would have eaten it'], [1, "I should've gone"], [1, 'I have need of it'], [2, 'I feel like something'],
    [2, 'I feel like to eat'], [3, 'I would go'], [3, 'I would have a car'], [4, "I'm used to living alone"],
    [4, 'I used to living there'], [5, 'I supposed to go'], [5, 'I suppose so'], [6, "It's not like that"], [7, 'If I were you'],
  ])('Day %i: "%s"는 통과하지 않는다', (day, s) => expect(usesPattern(s, LESSONS[day - 1].match)).toBe(false));
  it('둥근 따옴표도 인식한다', () => expect(usesPattern('I’ve been there', LESSONS[0].match)).toBe(true));
});

describe('체험 모드 교정', () => {
  it.each([
    [1, 'I have went to Japan two times', 'I have been to Japan two times'],
    [1, 'I have never ate sushi', 'I have never eaten sushi'],
    [2, 'I feel like to eat pizza', 'I feel like eating pizza'],
    [3, 'I would have went home', 'I would have gone home'],
    [4, "I'm used to live alone", 'I used to live alone'],
    [4, 'I used to drinking coffee', 'I used to drink coffee'],
    [5, 'I supposed to meet him', "I'm supposed to meet him"],
    [5, "Sorry, but I not supposed to go", "Sorry, but I'm not supposed to go"],
    [6, "It's not like I mad at you", "It's not like I'm mad at you"],
    [7, 'If I am you, I will take it', "If I were you, I'd take it"],
  ])('Day %i: %s', (day, input, output) => {
    expect(ask(day, input)).toMatchObject({ is_correct: false, pattern_used: true, corrected: output, user_original: input });
  });
  it('feel like + 명사는 건드리지 않는다', () => expect(ask(2, 'I feel like pizza').is_correct).toBe(true));
});

it('의문문 어순은 교정하지 않는다', () => expect(ask(5, 'Am I supposed to go?')).toMatchObject({ is_correct: true, pattern_used: true }));

describe('보스전', () => {
  it.each(REVIEWS.map((r) => [r.id, r] as const))('%s: 예문은 자기 패턴 하나로만 인식되고 교정되지 않는다', (_id, review) => {
    const { patterns } = reviewMission(review);
    for (const p of patterns) {
      expect(patterns.filter((q) => usesPattern(p.sample, q.match)).map((q) => q.key), p.sample).toEqual([p.key]);
      const r = mockTutor({ user_transcript: p.sample, target_pattern: '', scenario: '', mission_count: 0 }, patterns, () => ({ en: '', ko: '' }));
      expect(r.is_correct, p.sample).toBe(true);
    }
  });
  it.each(REVIEWS.map((r) => [r.id, r] as const))('%s: 남은 패턴마다 해석이 있는 유도 대사가 있다', (_id, review) => {
    const m = reviewMission(review);
    for (const p of m.patterns) {
      const others = m.patterns.filter((q) => q !== p).map((q) => q.key);
      const line = m.mockReply(0, others);
      expect(line.en, p.key).not.toBe('Tell me more!');
      expect(line.ko, p.key).not.toBe('');
      expect(m.nudge?.(0, others)?.pattern).toBe(p.pattern);
    }
  });
  it('would have went는 been이 아니라 gone으로 고친다', () => {
    const { patterns } = reviewMission(REVIEWS[0]);
    const r = mockTutor({ user_transcript: 'I would have went to bed', target_pattern: '', scenario: '', mission_count: 0 }, patterns, () => ({ en: '', ko: '' }));
    expect(r.corrected).toBe('I would have gone to bed');
  });
});

it('모든 드릴에 한글 문장이 있다 (ko / ko_prompt)', () => {
  for (const l of LESSONS) for (const d of l.drills) expect(d.ko, d.id).not.toBe('');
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
  const req = { user_transcript: 'I have been there', target_pattern: 'have + PP', scenario: 's', mission_count: 1 };
  const opts = { apiKey: 'sk-ant-k', recent: [], missionGoal: 3, patterns: lessonMission(lesson).patterns, mockReply: () => lesson.mockReplies[0] };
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
      expect(r.response.tutor_reply).toBe(lesson.mockReplies[0].en);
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

it('유튜브 링크만 임베드한다', () => {
  expect(toEmbedUrl('https://youtu.be/dQw4w9WgXcQ?t=30')).toContain('/embed/dQw4w9WgXcQ?playsinline=1&start=30');
  expect(toEmbedUrl('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toContain('dQw4w9WgXcQ');
  expect(toEmbedUrl('https://evil.com/watch?v=dQw4w9WgXcQ')).toBeNull();
  expect(toEmbedUrl('javascript:alert(1)')).toBeNull();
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
  const old = { completedDays: [1], cards: [{ id: 'a', user_original: 'x', native_upgrade: 'y', createdAt: 5 }, null, {}], settings: { quiet: true } } as unknown as Partial<AppState>;
  const s = withDefaults(old);
  expect(s.cards).toHaveLength(1);
  expect(s.cards[0]).toMatchObject({ reviewStage: 0, nextReviewAt: 5, matched_patterns: [] });
  expect(s.settings).toMatchObject({ quiet: true, handsFree: true, dailyGoal: 20, dark: false });
  expect(withDefaults(null)).toEqual(initialState);
  expect(withDefaults({ cards: 'broken', completedDays: null } as unknown as Partial<AppState>)).toEqual(initialState);
});

it('matched_patterns: 아는 key만 받고, 없는 옛 응답도 읽는다', () => {
  const { patterns } = reviewMission(REVIEWS[0]);
  const base = mockTutor({ user_transcript: 'I used to work and I feel like resting', target_pattern: '', scenario: '', mission_count: 0 }, patterns, () => ({ en: 'a', ko: 'b' }));
  expect([...base.matched_patterns].sort()).toEqual(['feel_like', 'used_to']);
  expect(parseTutorResponse({ ...base, pattern_used: false, matched_patterns: ['used_to', 'hack'] }, 'x', patterns)).toMatchObject({ matched_patterns: ['used_to'], pattern_used: true });
  const { matched_patterns: _old, ...legacy } = base;
  expect(parseTutorResponse(legacy, 'x', patterns).matched_patterns).toEqual([]);
  expect(parseTutorResponse(legacy, 'x', lessonMission(LESSONS[0]).patterns).matched_patterns).toEqual(['have_pp']);
});
