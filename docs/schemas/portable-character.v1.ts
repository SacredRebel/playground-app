/** B-09 proposed account projection, contingent on accepted B-08 and owner review. */
export type StockBodyV1 = 'aarav' | 'ananya';
export type StockPresetV1 = {version:1;stockId:StockBodyV1;height:number;width:number;smile:number;brow:number};
export type EyeColorV1 = '#493525'|'#426b70'|'#56724d'|'#9a773e'|'#53585e';
/** Select only these columns for account persistence; existing higher_selves identity stays canonical. */
export type AccountCharacterV1 = {
 user_id:string;character_id:string;character_schema_version:1;
 stock_body:StockBodyV1|null;stock_preset:StockPresetV1|null;
 skin:string;hair:string;outfit:string;eye_color:EyeColorV1|null;
 equipped_outfit_id:string|null;equipped_item_ids:string[];
};
export type AccountCharacterPatchV1 = Partial<Omit<AccountCharacterV1,'user_id'|'character_id'|'character_schema_version'>>;
/** Existing C-02/Worlds v1 wire keys only. No identity, credentials or dimensions. */
export type PortableCharacterCardV1 = {
 v:1;body:StockBodyV1;colors:{skin:string;hair:string;outfit:string;eyes:EyeColorV1|null};
 outfit:string|null;items:string[];
};
export const characterCardRpcV1 = 'my_portable_character_card_v1' as const;

/** Read exactly these private columns; do not select or send the whole higher_selves row to a world. */
export const accountCharacterSelectV1 =
 'user_id,character_id,character_schema_version,stock_body,stock_preset,skin,hair,outfit,eye_color,equipped_outfit_id,equipped_item_ids' as const;
/**
 * Import only after explicit account-sync consent. Validate the raw local record version
 * before C-01's tolerant device parser; never silently upgrade an unknown version.
 * A stock_preset must match stock_body. Switch both atomically, or clear preset on body switch.
 * Clear stock_body and stock_preset together to withdraw the portable stock representation.
 * Local figure/imported GLB stays local. Never translate linen/steward into invented item IDs.
 * The B-08 inventory catalog is the authority for grants; the narrower v1 wire alphabet is
 * 1–64 ASCII lowercase letters/digits/hyphens; max 32 item references, no duplicates.
 * A previously saved reference may become unavailable; remove stale entries individually.
 * Export rechecks current grants and filters unavailable entries without altering the account row.
 * Character ID and account owner are immutable. Legacy name/path stay private and intact.
 * Call the owner-only RPC for the shareable v1 card or null; never send private account fields.
 * A fragment is an appearance hint, not proof of entitlement, auth or a live revocation channel.
 * Clear cached cards on logout/account switch and never persist account cards in community storage.
 * The world currently maps stock bodies only; outfit/appearance rendering requires shared-kit parity.
 */
