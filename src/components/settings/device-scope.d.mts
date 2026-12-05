export const sharedKeys: readonly string[];
export function scopeKeys(owner: string | null): {character:string;theme:string;worlds:string;legacyWorlds:string;contribution:string};
export function safePreferences(value: unknown): Record<string, boolean | number | string>;
export function removeKeys(store: Pick<Storage,'removeItem'>, keys: readonly string[]): boolean;
export function readJSON(store: Pick<Storage,'getItem'>, key: string): unknown;
export function ownProfileExport(owner:string|null,profile:{id:string;display_name:string;region:string;public_opt_in:boolean}|null):{displayName?:string;region?:string;publicOptIn?:boolean};
