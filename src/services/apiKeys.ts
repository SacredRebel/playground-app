// Central place for user-provided API keys (Settings -> Connections).
// Keys live in localStorage only: never hardcoded, never committed.
export const OPENROUTER_KEY = 'playground-openrouter-key';
export const OPENAI_KEY = 'playground-openai-key';

export function getOpenRouterKey(): string | null {
  return localStorage.getItem(OPENROUTER_KEY);
}
export function getOpenAIKey(): string | null {
  return localStorage.getItem(OPENAI_KEY);
}
export function setKey(storageKey: string, value: string) {
  if (value.trim()) localStorage.setItem(storageKey, value.trim());
  else localStorage.removeItem(storageKey);
}
