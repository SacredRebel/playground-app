import {useEffect, useRef} from 'react';
import {backCloser} from '../lib/playground/back-close';

// Phones and tablets only: on a computer the browser's Back keeps leaving the page, as before.
const TOUCH = '(max-width: 639px), (pointer: coarse)';
let shared: ReturnType<typeof backCloser> | null = null;
function closer() {
  if (!shared) {
    shared = backCloser(window.history, run => void window.setTimeout(run, 0), () => crypto.randomUUID());
    shared.start();
    window.addEventListener('popstate', shared.moved);
  }
  return shared;
}

// While `open` is true, the phone's back button calls `close` instead of leaving the page.
export function useBackClose(open: boolean, close: () => void) {
  const latest = useRef(close);
  latest.current = close;
  useEffect(() => {
    if (!open || !window.matchMedia(TOUCH).matches) return;
    return closer().add(() => latest.current());
  }, [open]);
}
