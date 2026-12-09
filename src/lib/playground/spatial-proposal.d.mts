export type SpatialProposalPreview={kind:'preview';title:string;description:string};
export function prepareSpatialProposal(text:unknown):SpatialProposalPreview|{kind:'invalid';message:string};
