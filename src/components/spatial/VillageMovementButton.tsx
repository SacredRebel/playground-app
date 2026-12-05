import { useEffect, useRef } from 'react';
import { Button } from '../ui/button';

export function VillageMovementButton({ direction, symbol, disabled, onStep }: {
  direction: string;
  symbol: string;
  disabled: boolean;
  onStep: () => void;
}) {
  const timer = useRef<ReturnType<typeof setInterval>>();
  const repeated = useRef(false);
  const stop = () => clearInterval(timer.current);
  useEffect(() => {
    window.addEventListener('blur', stop);
    return () => {
      window.removeEventListener('blur', stop);
      stop();
    };
  }, []);
  useEffect(() => { if (disabled) stop(); }, [disabled]);

  return <Button aria-label={'Move ' + direction} disabled={disabled} className="touch-none select-none"
    onPointerDown={event => {
      if (!event.isPrimary || event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      stop();
      repeated.current = false;
      const started = performance.now();
      timer.current = setInterval(() => {
        if (performance.now() - started < 260) return;
        repeated.current = true;
        onStep();
      }, 85);
    }}
    onPointerUp={stop} onLostPointerCapture={stop} onPointerCancel={stop}
    onContextMenu={event => event.preventDefault()}
    onClick={event => {
      if (event.detail === 0 || !repeated.current) onStep();
    }}>{symbol}</Button>;
}
