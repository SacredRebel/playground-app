# Higher Self portable stock presets V3
Stacked on PR42 exact head 7d4eaf933173516af7273a079480b6da7f06f672. Preserve PR35 and issue31 release gates. No external generation or facial data.
- Generic stock-specific proportion and expression settings now travel with the current local human in the renderer. Width is uniform X/Z scaling; height scales Y. Expression offsets layer over the mixer, without frame accumulation. These are not identity-fitting morphs.
- Export/import a strict versioned 2KB JSON with no IDs beyond the two stock assets, no URL/photo/name/account or private model. Explicit export opt-in. Import only after matching stock loaded; no automatic download. Session/account change and clear reset state. Settings not baked into existing GLB export; portable preset is a separate file. Built-in wardrobe and colors remain procedural-only.
- New unit fixtures cover roundtrip, extra-field injection, malformed bounds and named expressions. Exact CI and rendered stock preview still required.
- Existing stock source and prior 10 clips remain canonical. No hosted sync/share, no fit or actual own-face reconstruction. Reconcile PR35, PR40 and PR42 before merge. 

- Added front/side/back/perspective camera buttons for same-geometry inspection. No generated reference images or orthographic exports. New original pendant/cuff GLB files generated and checked before commit (512/640 triangles), source and manifest in public/assets/avatars/lemuria and scripts/build-lemuria-accessories.mjs. These are unfitted prototypes.
- Pilot pricing corrected using official fal endpoint: $0.20 base + $0.10 PBR + $0.05 successful rig = $0.35 estimated; request not submitted. See AVATAR-STUDIO-V3-PILOT.json.
