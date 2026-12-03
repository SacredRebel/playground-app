// Virtual learning → approved physical mission → private evidence → independent verification.
// This module only describes and derives states. It never grants XP, land access, rewards or
// verification: those come exclusively from the canonical mission adapter and steward review.
import catalog from '../../../docs/missions/mission-seed.v3.json';
import type {MissionRef, MissionState, MissionSummary} from '../../../docs/missions/adapter-contract.v1';
import {onSiteAllowed, permissionNotice} from './land-permissions';
type CatalogMission = typeof catalog.missions[number];
export function catalogMission(r: MissionRef): CatalogMission | undefined {
  return catalog.missions.find(m => m.id === r.id && m.version === r.version);
}
// ---- Field readiness pipeline ------------------------------------------------------------

export const preparationChecks = [
  'I have read the mission instructions, safety notes and success criteria',
  'I will work only on public land, my own land, or land where I hold written permission',
  'I have checked weather, site and environmental restrictions for the day',
  'My evidence plan avoids faces, exact home locations and private information',
  'I understand an independent steward, not me, decides whether the work is verified',
] as const;

export type Stage =
  | 'learn' | 'prepare' | 'awaiting_activation' | 'ready_to_accept'
  | 'in_progress' | 'submit_evidence' | 'under_review' | 'needs_changes' | 'verified' | 'closed';

export type PipelineInput = {
  /** Local, self-reported: the learning simulation was finished on this device. Never proof of anything physical. */
  learned: boolean;
  preparation: readonly boolean[];
  /** Status from the canonical mission adapter; null when the mission could not be read. */
  missionStatus: MissionSummary['status'] | null;
  /** State of the member's accepted instance from the adapter; null when not accepted. */
  instanceState: MissionState | null;
};

export type PipelineView = {stage: Stage; step: number; title: string; next: string; canAccept: boolean; verified: boolean};

export const pipelineSteps = ['Preparatory learning', 'Prepare safely', 'Steward activation', 'Accept mission', 'Do the work and submit private evidence', 'Independent review', 'Verified'] as const;

const instanceStages: Record<MissionState, [Stage, number, string]> = {
  accepted: ['submit_evidence', 4, 'Do the approved work, then submit private evidence from My missions.'],
  in_progress: ['submit_evidence', 4, 'Do the approved work, then submit private evidence from My missions.'],
  submitted: ['under_review', 5, 'An independent steward will review your evidence.'],
  under_review: ['under_review', 5, 'An independent steward is reviewing your evidence.'],
  appealed: ['under_review', 5, 'An independent appeal steward is reviewing the decision.'],
  needs_changes: ['needs_changes', 4, 'The steward asked for changes. Revise and resubmit your evidence.'],
  verified: ['verified', 6, 'Verified by an independent steward. Points come from the verified ledger only.'],
  rejected: ['closed', 5, 'Not verified. You may appeal through My missions.'],
  cancelled: ['closed', 3, 'Mission cancelled.'],
  expired: ['closed', 3, 'Mission expired.'],
};

export function pipeline(input: PipelineInput): PipelineView {
  if (input.instanceState) {
    const found = instanceStages[input.instanceState];
    if (!found) throw Error('Unknown mission state');
    const [stage, step, next] = found;
    return {stage, step, title: pipelineSteps[step], next, canAccept: false, verified: stage === 'verified'};
  }
  const base = {canAccept: false, verified: false};
  if (!input.learned) return {...base, stage: 'learn', step: 0, title: pipelineSteps[0], next: 'Complete the preparatory learning activity.'};
  if (input.preparation.length !== preparationChecks.length || !input.preparation.every((v) => v === true))
    return {...base, stage: 'prepare', step: 1, title: pipelineSteps[1], next: 'Confirm every preparation check.'};
  if (input.missionStatus !== 'published')
    return {...base, stage: 'awaiting_activation', step: 2, title: pipelineSteps[2],
      next: input.missionStatus === null
        ? 'The mission service is unavailable. Nothing can be accepted right now.'
        : 'This mission is not published. A steward must approve its instructions, permissions, reviewer and capacity before anyone can accept it.'};
  return {stage: 'ready_to_accept', step: 3, title: pipelineSteps[3], next: 'Accept the published mission to begin.', canAccept: true, verified: false};
}

// ---- Field packet -------------------------------------------------------------------------

export type SiteChoice = {kind: 'public' | 'own' | 'host'} | {kind: 'named'; siteId: string};

export function siteCheck(mission: MissionRef, site: SiteChoice): {allowed: boolean; reason: string} {
  const m = catalogMission(mission);
  if (!m) return {allowed: false, reason: 'Mission not found in the catalog.'};
  if (site.kind === 'named') {
    if (!onSiteAllowed(site.siteId)) return {allowed: false, reason: permissionNotice(site.siteId)};
    return {allowed: true, reason: permissionNotice(site.siteId)};
  }
  if (site.kind === 'host') return {allowed: true, reason: 'Keep the host\'s written permission with your private evidence.'};
  if (site.kind === 'public') return {allowed: true, reason: 'Stay on publicly accessible areas and follow posted rules.'};
  return {allowed: true, reason: 'Work only on land you own or legally control.'};
}

export function fieldPacket(mission: MissionRef, preparation: readonly boolean[], site: SiteChoice) {
  const m = catalogMission(mission);
  if (!m) throw Error('Mission not found');
  if (preparation.length !== preparationChecks.length || !preparation.every((v) => v === true)) throw Error('Complete every preparation check first');
  const check = siteCheck(mission, site);
  if (!check.allowed) throw Error(check.reason);
  return {
    version: 1,
    status: 'self_reported_preparation_only',
    mission: {id: m.id, version: m.version, title: m.title, catalogStatus: m.status},
    site: site.kind === 'named' ? {kind: 'named', siteId: site.siteId} : {kind: site.kind},
    steps: m.steps,
    successCriteria: m.successCriteria,
    evidenceRequirements: m.evidenceRequirements,
    requiredPermissions: m.requiredPermissions,
    safetyNotes: m.safetyNotes,
    checks: [...preparationChecks],
    verification: 'independent_authorized_steward',
    note: 'Preparation is not evidence, permission or verified impact. No XP, reward or land access is granted by this packet.',
  };
}

