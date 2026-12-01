import { describe, expect, it } from 'vitest';
import { readRuntimeConfig } from '../src/lib/runtime-config';
import { GitHubStorage } from '../src/services/githubStorage';
import { getOpenAIKey, getOpenRouterKey } from '../src/services/apiKeys';

describe('foundation: safe defaults', () => {
  it('uses preview without credentials and leaves finance demo pages visible', () => {
    expect(readRuntimeConfig({})).toEqual({ mode: 'preview', backend: null, financePages: true });
  });
  it('supports hiding finance pages', () => {
    expect(readRuntimeConfig({ VITE_ENABLE_FINANCE_PAGES: 'false' }).financePages).toBe(false);
  });
  it('rejects partial or private configuration', () => {
    expect(() => readRuntimeConfig({ VITE_SUPABASE_URL: 'https://example.supabase.co' })).toThrow();
    expect(() => readRuntimeConfig({ VITE_SUPABASE_URL: 'https://example.supabase.co', VITE_SUPABASE_ANON_KEY: 'sb_secret_test' })).toThrow();
  });
  it('allows a public local configuration', () => {
    expect(readRuntimeConfig({ VITE_APP_ENV: 'development', VITE_SUPABASE_URL: 'http://127.0.0.1:54321', VITE_SUPABASE_ANON_KEY: 'sb_publishable_test' }).backend).not.toBeNull();
  });
  it('never returns provider credentials or writes to legacy GitHub', async () => {
    expect(getOpenAIKey()).toBeNull();
    expect(getOpenRouterKey()).toBeNull();
    const storage = new GitHubStorage();
    expect(storage.isConfigured()).toBe(false);
    await expect(storage.putFile('data/projects/example.json', '{}', 'test')).rejects.toThrow('disabled');
  });
});
