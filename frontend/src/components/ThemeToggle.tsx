import type { ColorScheme } from '../hooks/useColorScheme';

interface ThemeToggleProps {
  scheme: ColorScheme;
  onToggle: () => void;
}

export default function ThemeToggle({ scheme, onToggle }: ThemeToggleProps) {
  const isDark = scheme === 'dark';

  return (
    <button
      className="theme-toggle"
      type="button"
      aria-label={isDark ? 'فعال‌کردن حالت روشن' : 'فعال‌کردن حالت تاریک'}
      aria-pressed={isDark}
      onClick={onToggle}
    >
      <span className="theme-toggle-icon" aria-hidden="true">{isDark ? '☀' : '☾'}</span>
      <span className="theme-toggle-label">{isDark ? 'حالت روشن' : 'حالت تاریک'}</span>
    </button>
  );
}
