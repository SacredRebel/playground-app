// After a new release, a tab opened earlier asks for page files that no longer exist; one reload picks up the new release.
export const isStaleChunk = (e: unknown) => /dynamically imported module|Importing a module script failed|error loading dynamically imported module|ChunkLoadError/i.test(String((e as Error)?.message ?? e));
export function reloadOnceForNewRelease(): boolean {
  const key = 'pg-release-reload';
  if (sessionStorage.getItem(key)) return false;
  sessionStorage.setItem(key, '1');
  location.reload();
  return true;
}

