import { describe, expect, it } from 'vitest';
import type { AppState, NoteCard } from '../types';
import { absorb, fileName, hasProgress, pack, unpack } from './backup';
import { initialState } from './storage';

const card = (id: string, createdAt = 1) => ({ id, createdAt, user_original: 'I late', native_upgrade: "I'm late", nextReviewAt: 1, reviewStage: 0, matched_patterns: [] }) as unknown as NoteCard;
const mine: AppState = { ...initialState, completedDays: [1, 2], cards: [card('a')], streak: { count: 3, lastDate: '2026-12-30' }, settings: { ...initialState.settings, apiKey: 'sk-ant-mine', dailyGoal: 30 } };

describe('기록 백업', () => {
  it('묶었다 풀면 API 키만 빠지고 그대로다', () => {
    const text = pack(mine);
    expect(text).not.toContain('sk-ant-');
    expect(text).not.toContain('apiKey');
    expect(unpack(text)).toEqual({ ...mine, settings: { ...mine.settings, apiKey: '' } });
  });

  it('손으로 키를 넣은 파일을 가져와도 키는 버린다', () => {
    const file = JSON.parse(pack(mine));
    file.state.settings.apiKey = 'sk-ant-evil';
    file.state.videos = { 1: 'javascript:alert(1)', 2: 'https://youtu.be/x' };
    const got = unpack(JSON.stringify(file))!;
    expect(got.settings.apiKey).toBe('');
    expect(got.videos).toEqual({ 2: 'https://youtu.be/x' });
  });

  it('다른 파일은 받지 않는다', () => {
    for (const bad of ['', 'hello', '{}', 'null', '[]', '{"app":"bananaspeak"}', '{"app":"other","state":{}}']) expect(unpack(bad)).toBeNull();
  });

  it('쓰던 기기에서는 합치고, 내 설정과 키를 지킨다', () => {
    const theirs = unpack(pack({ ...initialState, completedDays: [2, 5], cards: [card('b', 2)], resume: { day: 1 } as AppState['resume'] }))!;
    const got = absorb(mine, theirs);
    expect([...got.completedDays].sort()).toEqual([1, 2, 5]);
    expect(got.cards.map((c) => c.id)).toEqual(['b', 'a']);
    expect(got.resume).toBeNull();
    expect(got.settings).toEqual(mine.settings);
  });

  it('새 기기에서는 설정도 가져오지만 키는 그 기기 것을 쓴다', () => {
    const fresh = { ...initialState, settings: { ...initialState.settings, apiKey: 'sk-ant-new' } };
    expect(hasProgress(fresh)).toBe(false);
    expect(absorb(fresh, unpack(pack(mine))!).settings).toEqual({ ...mine.settings, apiKey: 'sk-ant-new' });
  });

  it('파일 이름에 날짜가 들어간다', () => {
    expect(fileName(new Date(2026, 11, 30))).toBe('bananaspeak-2026-12-30.json');
  });
});
