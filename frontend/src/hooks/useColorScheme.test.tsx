import { act, renderHook } from '@testing-library/react';
import { useColorScheme } from './useColorScheme';

describe('useColorScheme', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  it('restores, applies, and persists the selected scheme', () => {
    window.localStorage.setItem('bazarcheh-color-scheme', 'dark');
    const { result } = renderHook(() => useColorScheme());

    expect(result.current.scheme).toBe('dark');
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');

    act(() => result.current.toggleScheme());

    expect(result.current.scheme).toBe('light');
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
    expect(window.localStorage.getItem('bazarcheh-color-scheme')).toBe('light');
  });
});
