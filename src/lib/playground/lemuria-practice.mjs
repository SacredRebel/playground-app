// L86-07: practice-only projection of the existing Lemuria Live shared response.
// The caller must bind this response to its current authenticated account/session.
// This is presentation/save state, never evidence, a verified ledger or an ownership grant.
export const practiceActivities = Object.freeze(['garden','habitat','water','gathering','explore']);
export function practiceCompletion(shared, activity) {
  if (!practiceActivities.includes(activity) || !shared || typeof shared !== 'object' ||
      !Array.isArray(shared.done) || !Array.isArray(shared.keepsakes) ||
      !shared.done.includes(activity) || !shared.keepsakes.includes(activity)) return null;
  return Object.freeze({mode:'simulation', activity, progressKey:'coop-'+activity, round:1, attempts:1});
}
// Input is an already parsed GameSave v1. Output must be parsed again by game-save.ts
// before passing to createGameSync. Neither the receipt nor this save can grant XP.
export function applyPracticeCompletion(save, shared, activity) {
  const result = practiceCompletion(shared, activity);
  if (!result) return save;
  const activities = save.progress.activities;
  const old = activities[result.progressKey];
  if (old?.round >= 1) return save;
  if (!old && Object.keys(activities).length >= 64) return save;
  return {...save, progress:{...save.progress, activities:{...activities,
    [result.progressKey]:{round:1, attempts:Math.max(1,old?.attempts??0)}}}};
}
