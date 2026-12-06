/** B-07 candidate. Explicit opt-in to account sync; no whole-localStorage uploads. */
export const interfacePreferencesVersion = 1 as const;
export const interfacePreferencesTable = 'interface_preferences_v1' as const;
export type InterfaceThemeV1 = {
 id: string; name: string;
 background: string; glow: string; card: string; accent: string; text: string;
 radius: 'soft' | 'round'; cardStyle: 'glass' | 'solid' | 'soft';
 font: 'serif' | 'sans' | 'rounded'; icons: 'emoji' | 'line';
 motion: 'full' | 'gentle' | 'still'; globe: 'night' | 'day' | 'minimal';
};
export type InterfacePreferencesV1 = {
 user_id: string;
 active_theme_id: string; custom_themes: InterfaceThemeV1[];
 color_mode: 'system' | 'light' | 'dark';
 reduced_motion: boolean; high_contrast: boolean;
 globe_rotation_speed: number; node_size: number;
 show_connections: boolean; auto_rotate: boolean;
};
export type InterfacePreferencesPatchV1 = Partial<Omit<InterfacePreferencesV1,'user_id'>>;
/** Use authenticated own user ID. Load with maybeSingle; no row means not synced.
 * On explicit opt-in, insert own whitelisted settings (or load existing snapshot).
 * Update only changed fields; update active_theme_id and custom_themes together.
 * Concurrent writes to the same field are last committed write wins.
 * Keep the per-device sync switch local, default off; stop requests when off.
 * Delete own row only on explicit cloud deletion, not ordinary device opt-out.
 * Never upload identity, secrets, voice, location, private choices or local history.
 * Clear account cache and cancel pending writes on logout/switch. UI reuses validateTheme
 * and contrast correction before rendering. No world-frame sharing of this table.
 */
