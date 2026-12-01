// Legacy browser credentials are disabled. Replace provider calls with authenticated
// server functions in a later phase; never accept or expose provider secrets here.
export const OPENROUTER_KEY = 'playground-openrouter-key';
export const OPENAI_KEY = 'playground-openai-key';
export function getOpenRouterKey(): null { return null; }
export function getOpenAIKey(): null { return null; }
export function setKey(storageKey: string, _value: string): void {
  if (storageKey === OPENROUTER_KEY || storageKey === OPENAI_KEY) localStorage.removeItem(storageKey);
}
