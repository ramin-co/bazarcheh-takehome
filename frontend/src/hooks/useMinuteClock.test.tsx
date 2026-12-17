import { act, renderHook } from '@testing-library/react';
import { useMinuteClock } from './useMinuteClock';

describe('useMinuteClock', () => {
  it('refreshes from the browser clock once per minute', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-26T08:00:00Z'));
    const { result, unmount } = renderHook(() => useMinuteClock());

    expect(result.current.toISOString()).toBe('2026-10-26T08:00:00.000Z');
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(result.current.toISOString()).toBe('2026-10-26T08:01:00.000Z');

    unmount();
    vi.useRealTimers();
  });
});
