import type {AvatarStyle} from './avatar-style';

// What the kit needs to draw a person. A host's richer record (name, path, ...) fits this shape.
export type CharacterLook={skin:string;hair:string;outfit:string;style?:AvatarStyle};
export type Position={x:number;z:number};

// A colour left at its default means "natural": the body keeps its own texture.
export const naturalColors={skin:'#b97a57',hair:'#33251d',outfit:'#176b5b'} as const;
