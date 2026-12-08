// Client response ownership only. Server authorization remains authoritative.
export function createConnectRequestGate() {
  let sequence = 0;
  let current: { id: number; quiet: boolean } | null = null;
  return {
    begin(quiet: boolean): number | null {
      if (current && (quiet || !current.quiet)) return null;
      current = { id: ++sequence, quiet };
      return current.id;
    },
    owns(id: number): boolean { return current?.id === id; },
    finish(id: number): boolean {
      if (current?.id !== id) return false;
      current = null;
      return true;
    },
    cancelPoll() { if (current?.quiet) current = null; },
    invalidate() { current = null; },
    mutationPending() { return current !== null && !current.quiet; },
  };
}
