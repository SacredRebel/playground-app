// Bare panel mode (?panel=1): a community world shows Playground's character or wallet page inside its own panel.
// Playground still owns that code; the world only frames it.
export const PANEL_PATHS = ['/avatar', '/wallet'];
export function isPanel(pathname: string, search: string) {
  return PANEL_PATHS.includes(pathname) && new URLSearchParams(search).get('panel') === '1';
}

// The only sites told that a character was saved. Never '*'.
export const PANEL_PARENTS = [
  'https://worlds.lemuria.life',
  'https://lemuria-worlds.vercel.app',
  'http://localhost:5173', 'http://127.0.0.1:5173',
  'http://localhost:4173', 'http://127.0.0.1:4173',
];

// No personal data, tokens or session in the message. A target origin that is not the parent's drops the
// message silently, so posting to each allowed origin reaches the parent only if it is on the list.
export function notifyCharacterSaved(win: Pick<Window, 'parent'> = window) {
  if (win.parent === win) return;
  for (const origin of PANEL_PARENTS) win.parent.postMessage({ source: 'playground', type: 'character-saved' }, origin);
}
