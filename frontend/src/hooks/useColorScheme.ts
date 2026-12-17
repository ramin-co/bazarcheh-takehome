import { useEffect, useState } from 'react';

export type ColorScheme = 'light' | 'dark';

const STORAGE_KEY = 'bazarcheh-color-scheme';

function getInitialScheme(): ColorScheme {
  if (typeof window === 'undefined') return 'light';

  try {
    const storedScheme = window.localStorage.getItem(STORAGE_KEY);
    if (storedScheme === 'light' || storedScheme === 'dark') return storedScheme;
  } catch {
    // Theme selection still works when storage is disabled.
  }

  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function useColorScheme() {
  const [scheme, setScheme] = useState<ColorScheme>(getInitialScheme);

  useEffect(() => {
    document.documentElement.dataset.theme = scheme;

    try {
      window.localStorage.setItem(STORAGE_KEY, scheme);
    } catch {
      // Do not block the UI when browser storage is unavailable.
    }
  }, [scheme]);

  return {
    scheme,
    toggleScheme: () => setScheme((current) => (current === 'dark' ? 'light' : 'dark')),
  };
}
