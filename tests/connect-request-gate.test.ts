import { describe, expect, it } from 'vitest';
import { createConnectRequestGate } from '../src/lib/playground/connect-request-gate';

describe('Connect client response ownership', () => {
  it('lets an intentional action supersede a polling response', () => {
    const gate = createConnectRequestGate();
    const poll = gate.begin(true)!;
    const action = gate.begin(false)!;
    expect(gate.owns(poll)).toBe(false);
    expect(gate.finish(poll)).toBe(false);
    expect(gate.owns(action)).toBe(true);
    expect(gate.mutationPending()).toBe(true);
    expect(gate.finish(action)).toBe(true);
  });
  it('does not overlap user mutations or start polls during a mutation', () => {
    const gate = createConnectRequestGate();
    const action = gate.begin(false)!;
    expect(gate.begin(true)).toBeNull();
    expect(gate.begin(false)).toBeNull();
    expect(gate.finish(action)).toBe(true);
    expect(gate.begin(true)).not.toBeNull();
  });
  it('rejects obsolete responses when selecting a pending invitation', () => {
    const gate = createConnectRequestGate();
    const old = gate.begin(true)!;
    gate.cancelPoll();
    const next = gate.begin(true)!;
    expect(gate.owns(old)).toBe(false);
    expect(gate.finish(old)).toBe(false);
    expect(gate.owns(next)).toBe(true);
  });
  it('does not cancel a mutation as if it were a poll', () => {
    const gate = createConnectRequestGate();
    const action = gate.begin(false)!;
    gate.cancelPoll();
    expect(gate.owns(action)).toBe(true);
  });
  it('rejects delayed results across teardown and effect restart', () => {
    const gate = createConnectRequestGate();
    const old = gate.begin(false)!;
    gate.invalidate();
    const next = gate.begin(true)!;
    expect(gate.owns(old)).toBe(false);
    expect(gate.finish(old)).toBe(false);
    expect(gate.owns(next)).toBe(true);
  });
  it('does not share response ownership across account-mounted instances', () => {
    const first = createConnectRequestGate();
    const second = createConnectRequestGate();
    const old = first.begin(false)!;
    first.invalidate();
    expect(second.mutationPending()).toBe(false);
    expect(first.owns(old)).toBe(false);
    expect(second.begin(true)).not.toBeNull();
  });
  it('does not stack overlapping refresh polls', () => {
    const gate = createConnectRequestGate();
    const first = gate.begin(true)!;
    expect(gate.begin(true)).toBeNull();
    expect(gate.finish(first)).toBe(true);
    expect(gate.begin(true)).not.toBeNull();
  });
});
