import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatTime, isLow, startSectionTimer } from './timer';

describe('section timer', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('formats and flags the last minute', () => {
    expect(formatTime(600000)).toBe('10:00');
    expect(formatTime(61999)).toBe('1:01');
    expect(isLow(60000)).toBe(false);
    expect(isLow(59999)).toBe(true);
  });

  it('counts down and expires once', () => {
    const tick = vi.fn();
    const expire = vi.fn();
    startSectionTimer(Date.now() + 60000, tick, expire);
    expect(tick).toHaveBeenLastCalledWith(60000);
    vi.advanceTimersByTime(120000);
    expect(tick).toHaveBeenLastCalledWith(0);
    expect(expire).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('stops without expiring', () => {
    const expire = vi.fn();
    startSectionTimer(Date.now() + 60000, () => {}, expire)();
    vi.advanceTimersByTime(120000);
    expect(expire).not.toHaveBeenCalled();
  });
});
