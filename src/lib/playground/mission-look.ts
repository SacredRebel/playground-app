// How a mission looks on the board and where it stands on your track. Pictures are drawn glyphs per category.
export const CATEGORY_EMOJI: Record<string, string> = {
  soil: '🪱', water: '💧', biodiversity: '🦋', energy: '☀️', community: '🤝', education: '📚', media: '🎥', technology: '🛠️', land: '🌄', network: '🕸️',
};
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
