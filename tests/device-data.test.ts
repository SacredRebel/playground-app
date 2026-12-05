import {describe, it, expect} from 'vitest';
import {deviceData} from '../src/components/settings/device-data';

describe('device data export', () => {
  it('keeps what the person made and leaves out sign-in tokens and keys', () => {
    const items: [string, string][] = [['app-settings', '{"nodeSize":5}'], ['theme', 'dark'], ['sb-abc-auth-token', 'x'], ['playground-github-token', 'x'], ['playground-openai-key', 'x']];
    const store = {length: items.length, key: (i: number) => items[i]?.[0] ?? null, getItem: (k: string) => items.find(e => e[0] === k)?.[1] ?? null};
    expect(deviceData(store)).toEqual({'app-settings': {nodeSize: 5}, theme: 'dark'});
  });
});
