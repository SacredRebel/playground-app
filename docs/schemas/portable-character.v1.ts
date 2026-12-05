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
