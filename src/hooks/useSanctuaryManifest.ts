import { useEffect, useState } from 'react';
import { canWalk, sanctuaryRoot, type SanctuaryManifest } from '../lib/playground/sanctuary';

export function useSanctuaryManifest() {
  const [attempt, setAttempt] = useState(0);
  const [manifest, setManifest] = useState<SanctuaryManifest>();
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(sanctuaryRoot + 'manifest.json', { signal: controller.signal });
        if (!response.ok) throw new Error('Manifest unavailable');
        const data: SanctuaryManifest = await response.json();
        if (data.schema !== 'lemuria-world-asset/v1' || !canWalk(data, data.spawn)) {
          throw new Error('Invalid manifest');
        }
        if (!controller.signal.aborted) setManifest(data);
      } catch {
        if (!controller.signal.aborted) setError(true);
      }
    }
    void load();
    return () => controller.abort();
  }, [attempt]);

  function retry() {
    setError(false);
    setAttempt(previous => previous + 1);
  }
  return { manifest, error, retry };
}
