import { describe, expect, it } from 'vitest';
import { resample, voiceMeter } from './ear';
import { HEAR_RATE, spellNumbers } from './moonshine';

const tone = (level: number, n = 4096) => Float32Array.from({ length: n }, (_, i) => Math.sin(i / 5) * level);

describe('앱에 든 음성 인식', () => {
  it('48kHz 녹음을 16kHz로 줄여도 길이와 크기가 맞는다', () => {
    const out = resample(new Float32Array(48_000).fill(0.5), 48_000);
    expect(out.length).toBe(HEAR_RATE);
    expect(out.every((v) => Math.abs(v - 0.5) < 1e-6)).toBe(true);
  });

  it('조용한 방에서는 말소리만 말로 본다', () => {
    const loud = voiceMeter();
    expect(loud(tone(0.002))).toBe(false);
    expect(loud(tone(0.1))).toBe(true);
    expect(loud(tone(0.002))).toBe(false);
  });

  it('켜자마자 무음이 들어와도 시끄러운 방에 적응한다', () => {
    const loud = voiceMeter();
    loud(new Float32Array(4096));
    const noisy = Array.from({ length: 80 }, () => loud(tone(0.02)));
    expect(noisy[noisy.length - 1]).toBe(false);
    expect(loud(tone(0.2))).toBe(true);
  });

  it('작은 숫자는 글자로, 시각은 그대로 적는다', () => {
    expect(spellNumbers('David goes home at 6.')).toBe('David goes home at six.');
    expect(spellNumbers('12 eggs, 2 cups')).toBe('twelve eggs, two cups');
    for (const same of ['at 7:30', 'at 10:10', 'at 6pm', '1.5 hours', '25 people']) expect(spellNumbers(same)).toBe(same);
  });
});
