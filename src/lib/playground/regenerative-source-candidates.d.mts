import type {Kind} from './world-builder';
export type RegenerativeSourceCandidate=Readonly<{id:string;title:string;publisher:string;url:string;kinds:readonly Kind[];fact:string;question:string;unknown:string;reviewState:'pending_steward_review';siteSpecific:false;checkedOn:string}>;
export const regenerativeSourceCandidates:readonly RegenerativeSourceCandidate[];
export function selectRegenerativeReferences(kind:unknown):RegenerativeSourceCandidate[];
