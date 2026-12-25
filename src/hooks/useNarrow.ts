import {useEffect, useState} from 'react';

// True on a phone (under 640 px, where the bottom bar replaces the side menu).
const QUERY = '(max-width: 639px)';
export function useNarrow() {
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.matchMedia(QUERY).matches);
  useEffect(() => {
    const m = window.matchMedia(QUERY), f = () => setNarrow(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  return narrow;
}
