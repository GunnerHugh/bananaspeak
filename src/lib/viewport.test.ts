import { describe, expect, it } from 'vitest';
import { measure } from './viewport';

describe('보이는 화면 맞추기', () => {
  it('키보드가 뜨면 남은 높이에 맞추고 밀려난 만큼 따라간다', () => {
    expect(measure(800, { height: 450, offsetTop: 0 })).toEqual({ height: 450, top: 0, keyboard: 350 });
    expect(measure(800, { height: 450, offsetTop: 200 })).toEqual({ height: 450, top: 200, keyboard: 150 });
  });
  it('키보드가 닫힌 뒤 남은 밀림은 무시한다', () => {
    expect(measure(800, { height: 800, offsetTop: 24 })).toEqual({ height: 800, top: 0, keyboard: 0 });
  });
});
