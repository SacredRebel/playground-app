// How a mission looks on the board and where it stands on your track. Pictures are drawn glyphs per category.
export const CATEGORY_EMOJI: Record<string, string> = {
  soil: '🪱', water: '💧', biodiversity: '🦋', energy: '☀️', community: '🤝', education: '📚', media: '🎥', technology: '🛠️', land: '🌄', network: '🕸️',
};
// The library's own name for each group, and one colour per group. The colour is only ever mixed into the card's own
// ground (never behind small words at full strength), so it follows every mood. Gold stays for the main action.
export const CATEGORY_LOOK: Record<string, {label: string; colour: string}> = {
  soil: {label: 'Soil & food', colour: '#b0703c'}, water: {label: 'Water & watersheds', colour: '#3f9ccb'},
  biodiversity: {label: 'Biodiversity', colour: '#7fae4e'}, energy: {label: 'Energy & circularity', colour: '#e07b39'},
  community: {label: 'Community & wellbeing', colour: '#d56a84'}, education: {label: 'Education & wisdom', colour: '#8b7bd8'},
  media: {label: 'Creative & media', colour: '#c062b2'}, technology: {label: 'Technology & Playground', colour: '#5a86dc'},
  land: {label: 'Land & settlements', colour: '#5f9f7c'}, network: {label: 'Network & partnerships', colour: '#35a79f'},
};
export const categoryLook = (category: string) => CATEGORY_LOOK[category] ?? {label: category, colour: '#8f9a80'};

// The board's cards in their groups, in the order the library sent them.
export function byCategory<T extends {category: string}>(items: T[]): {category: string; items: T[]}[] {
  const groups = new Map<string, T[]>();
  for (const m of items) groups.set(m.category, [...(groups.get(m.category) ?? []), m]);
  return [...groups].map(([category, list]) => ({category, items: list}));
}
export const categoryEmoji = (category: string) => CATEGORY_EMOJI[category] ?? '🌱';

// Difficulty as 1 to 3 filled dots.
export const difficultyDots = (d: string) => (d === 'advanced' ? 3 : d === 'intermediate' ? 2 : 1);

// The four stops of your track: accepted, doing, proof sent, reviewed. Null: the mission left the track (cancelled or expired).
export const TRACK = ['Accepted', 'Doing', 'Proof sent', 'Reviewed'] as const;
export function trackStop(state: string): number | null {
  switch (state) {
    case 'accepted': return 0;
    case 'in_progress': case 'needs_changes': return 1;
    case 'submitted': case 'under_review': case 'appealed': return 2;
    case 'verified': case 'rejected': return 3;
    default: return null;
  }
}
