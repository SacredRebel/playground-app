// Virtual learning → approved physical mission → private evidence → independent verification.
// This module only describes and derives states. It never grants XP, land access, rewards or
// verification: those come exclusively from the canonical mission adapter and steward review.
import catalog from '../../../docs/missions/mission-seed.v3.json';
import worldsData from '../../data/seven-worlds.v1.json';
import type {MissionRef, MissionState, MissionSummary} from '../../../docs/missions/adapter-contract.v1';
import {activities, type Activity} from './world-activities';
import {regenerationActivities} from './regeneration-activities';
import {onSiteAllowed, permissionNotice} from './land-permissions';

export const domains = ['gardening', 'water', 'learning', 'cooperation', 'community-design', 'restoration', 'architecture'] as const;
export type Domain = typeof domains[number];
export const domainLabels: Record<Domain, string> = {
  gardening: 'Interactive gardening',
  water: 'Water stewardship',
  learning: 'Learning',
  cooperation: 'Cooperative community work',
  'community-design': 'Community design',
  restoration: 'Ecological restoration',
  architecture: 'Architectural construction',
};

type CatalogMission = typeof catalog.missions[number];
export type WorldPath = {
  worldId: string;
  worldTitle: string;
  domain: Domain;
  activityId: string;
  summary: string;
  /** Ordered from first step to most demanding. All must exist in the 200-mission catalog. */
  missions: MissionRef[];
  /** Site where the virtual world is set. On-site work there needs a written permission record. */
  siteId: string | null;
};

const ref = (id: string): MissionRef => ({id, version: 1});
const worldTitle = (id: string) => worldsData.worlds.find((w) => w.id === id)?.title ?? id;

export const worldPaths: WorldPath[] = [
  {worldId: 'living-gardens', domain: 'gardening', activityId: 'garden', siteId: null,
    summary: 'Tend virtual garden beds, then document and improve a real garden you have permission to work in.',
    missions: ['soil-01', 'soil-07', 'soil-08', 'soil-03', 'soil-19'].map(ref)},
  {worldId: 'water-sanctuary', domain: 'water', activityId: 'water', siteId: null,
    summary: 'Practise watershed observation, then record real observations from public access or permitted land.',
    missions: ['water-01', 'water-08', 'water-07', 'water-11', 'water-19'].map(ref)},
  {worldId: 'house-of-wisdom', domain: 'learning', activityId: 'wisdom', siteId: null,
    summary: 'Learn in the House of Wisdom, then create or translate approved learning resources.',
    missions: ['education-01', 'education-07', 'education-03', 'education-11', 'education-04'].map(ref)},
  {worldId: 'community-circle', domain: 'cooperation', activityId: 'community', siteId: null,
    summary: 'Organise a cooperative regeneration circle, then support a real community project with its steward.',
    missions: ['community-04', 'community-01', 'community-09', 'community-02', 'community-06'].map(ref)},
  {worldId: 'lemurian-sanctuary', domain: 'community-design', activityId: 'design', siteId: null,
    summary: 'Lay out a walkable regenerative community in the World Builder, then prepare research-backed concepts.',
    missions: ['land-09', 'land-15', 'community-19', 'land-20'].map(ref)},
  {worldId: 'black-mountain-ranch', domain: 'restoration', activityId: 'restore', siteId: 'black-mountain-ranch',
    summary: 'Explore the conceptual ranch twin, then restore habitat at a local site where you hold written permission.',
    missions: ['biodiversity-01', 'biodiversity-07', 'biodiversity-03', 'biodiversity-15', 'biodiversity-06'].map(ref)},
  {worldId: 'future-earth', domain: 'architecture', activityId: 'build', siteId: null,
    summary: 'Design regenerative buildings virtually, then research materials and passive design for real projects.',
    missions: ['land-10', 'land-13', 'land-12', 'energy-01', 'energy-05'].map(ref)},
].map((p) => ({...p, worldTitle: worldTitle(p.worldId)})) as WorldPath[];

export const allActivities: Activity[] = [...activities, ...regenerationActivities];
export function activityFor(path: WorldPath): Activity | undefined {
  return allActivities.find((a) => a.id === path.activityId);
}
export function catalogMission(r: MissionRef): CatalogMission | undefined {
  return catalog.missions.find((m) => m.id === r.id && m.version === r.version);
}
export function pathFor(worldId: string) {
  return worldPaths.find((p) => p.worldId === worldId);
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

export const pipelineSteps = ['Learn virtually', 'Prepare safely', 'Steward activation', 'Accept mission', 'Do the work and submit private evidence', 'Independent review', 'Verified'] as const;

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
  if (!input.learned) return {...base, stage: 'learn', step: 0, title: pipelineSteps[0], next: 'Complete the virtual learning activity for this world.'};
  if (input.preparation.length !== preparationChecks.length || !input.preparation.every((v) => v === true))
    return {...base, stage: 'prepare', step: 1, title: pipelineSteps[1], next: 'Confirm every preparation check.'};
  if (input.missionStatus !== 'published')
    return {...base, stage: 'awaiting_activation', step: 2, title: pipelineSteps[2],
      next: input.missionStatus === null
        ? 'The mission service is unavailable. Nothing can be accepted right now.'
        : 'This mission is still a draft. A steward must approve its instructions, permissions, reviewer and capacity before anyone can accept it.'};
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

/** Missions a world path offers for remote work, local work or neither (when the only site is unpermitted). */
export function missionModes(path: WorldPath) {
  return path.missions.map((r) => {
    const m = catalogMission(r);
    if (!m) throw Error('Unknown mission ' + r.id);
    const remote = m.regionScope !== 'local';
    return {
      ...r, title: m.title, xp: m.xp, status: m.status, regionScope: m.regionScope,
      remote,
      onWorldSite: path.siteId ? onSiteAllowed(path.siteId) : null,
    };
  });
}
