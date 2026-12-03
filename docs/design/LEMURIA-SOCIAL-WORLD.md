# Lemuria social world — review candidate
Base: combined launch candidate PR #28 at 0ca991a59a92b113f95fcddf9b1a10cac5be2578. Preserve the existing launch gates, verified progression, private GLB import, stock models, Future Earth regions, and Black Mountain proposal. No deployment or hosted writes.

## Implemented candidate
- The existing procedural character has elongated ears, balanced eyes and restrained golden garment detail. Imported human meshes are not modified, published, or sent to other players. This is not a face reconstruction pipeline or a photorealistic new mesh.
- Same-origin browser tabs can opt into a regional room: ephemeral aliases, bounded virtual positions, remote placeholder avatars, nearby text, session-only block/leave. The room shares movement and text with its members; proximity is a client display filter, not a confidentiality boundary.
- Direct one-to-one WebRTC voice experiment: invitation and explicit microphone acceptance on both sides; end/leave/block/out-of-range cleanup. No TURN/STUN service configured. No call recording feature. Network delivery and permissions need actual testing; peer aliases and signals are untrusted, not authenticated identity assertions.
- Private remote channel adapter behind VITE_SOCIAL_WORLD_BETA, disabled by default. Do not enable on public or hosted environments. No RLS policy was added and no hosted access was used. Existing account ID is not sent as a room alias.
- Feature-detected WebXR sessions using the existing Three.js renderer: experimental VR and small unregistered AR scene. Ordinary browser mode remains. No GPS, surveyed twin, headset-controller navigation or immersive chat UI validation.

## Target design
Higher Self should be a recognizable, consented 1:1 human likeness, with optional subtle Lemurian styling: softly tapered ears, human skin texture, realistic eyes, natural hair, elegant botanical fabrics and turquoise/emerald/gold detailing. No mandatory fantasy anatomy, spiritual rank based on appearance, or synthetic racial changes.
Keep the source photograph and scan private. Add opt-in capture of user's own face, explicit permission and deletion, identity-preserving neutral mesh and rig, expression blendshapes, hair and garment layer, device-tier LOD, quality review before sharing; provide stylized alternative. No face recognition, identity verification, or biometric database implied. A licensed reconstruction pipeline and rigged assets are required; don't choose a paid provider or upload face images without approval.
Future Earth is a living social portal: Enter World, walk, meet, speak, choose a destination, collaborate on a mission. Keep map-first navigation; avoid duplicate profile systems. Black Mountain is a proposal, not a claim of ownership or physical access.

## Release gates
1. Exact-head build/typecheck/unit test and existing journey tests; verify both desktop and 390px. Test two tabs, moves, room isolation, text, block and expiry; two users across devices, denial and opt-out. Verify microphone tracks stop on all teardown paths, permission refusal, ICE reordering, reconnect and simultaneous invites.
2. Before any remote enablement, use an authorized disposable Supabase project. Design private channel authorization with explicit room membership, server-bound identity/role, per-room allowlists, ban/block enforcement, server-side rate limits, reporting/moderation and retention controls; verify anonymous, nonmember and cross-room access denied. Client aliases, distances, and block filters are not security boundaries. Never enable a public channel fallback. No service keys in browser.
3. Use approved voice service/ICE relay with short-lived credentials, consent, safety and abuse controls, and verify two devices on independent networks. Real multi-user proximity voice requires spatial audio and server-enforced channel access; direct voice preview is only one-to-one.
4. Test supported headset and AR device with secure origin; validate XR frame loop, session cleanup, controller locomotion/teleport, comfort settings, immersive voice/text UI and AR placement/hit-testing. Do not claim device support until hardware-tested.
5. Review face scanning vendor or local pipeline, consent/storage/deletion, asset licensing and realistic face fidelity, privacy-preserving opt-in sharing. Add interoperable avatar rig and LOD budget. Imported private models currently only render locally, never remotely.
6. Keep existing PR #24 hosted acceptance and PR #25/#28 sequencing; no Vercel publication, token changes, financial activation, migrations or paid generation in this branch.

Status: candidate source committed; test and hardware/hosted acceptance pending. Existing dedicated hosted Supabase access was previously denied per docs/STATUS.md. Paul can review this stacked PR without merging or replacing the existing launch candidate.


## Social workspace expansion — December 2 UTC
The existing PR #29 is extended, not replaced. Other app-wide design work is intentionally untouched.
- Desktop: world canvas plus right-hand Connect dock; mobile: stacked, touch-friendly controls. Emerald/turquoise/gold, restrained architecture. Live local minimap, clickable traveler labels, region-scoped rooms and stone-framed portals.
- Connect tabs: Chat (Nearby and World room channels, timestamps, message count, connection feedback), People (distance, voice invitation and session block), Portals (distance and existing mission discovery).
- Voice: explicit consent, mute/unmute, end/decline, nearby eligibility. Solo mode remains default. No direct private messaging claim, no persistent chat history, no recording. Room broadcasts including nearby messages remain observable by room members; client filters are not authorization.
- Preserve the original tested solo spatial route and add a distinct Future Earth social entry in Higher Self.
- Add bounded chat scope parser tests and a two-tab desktop/mobile browser fixture for actual local communication, movement, room-wide delivery beyond proximity, block/leave, region isolation and overflow. Existing browser gate invokes it; no workflow change.
- Remaining: exact-head CI, cross-device authorized rooms, rate enforcement, moderation/reporting, persistent consented contacts/private conversations, TURN and headset controls, realistic likeness pipeline. Do not expose VITE_SOCIAL_WORLD_BETA until security and hosting gates are satisfied. No finance, hosted DB, deployment or unrelated navigation changes.
