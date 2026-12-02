export const pilotClipNames: readonly ['Idle','Walk','Sit','Dance','Wave','Smile','Blink','Run','Meditation','Speak'];
export type PilotClip = typeof pilotClipNames[number];
export function buildHumanPilot(bytes: Uint8Array | ArrayBuffer): Uint8Array;
export function readPilotGlb(bytes: Uint8Array | ArrayBuffer): {doc: unknown; bin: Uint8Array};
