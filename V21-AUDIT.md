# FaceShooter V21 — Icon HUD / API audit

## UI
- New `VirtualControls` used in Arcade and active team-camera modes, not the old marker mode. Local video remains untouched and fills the viewport. Icons only by default; accessible names and tooltips remain.
- AK/M4 are separate selectable inventory icons in Arcade; the team mode retains its pre-match equipment selection and shows the selected equipment in the status area. Team engine does not implement magazine/reload or weapon switching mid-round; no fake button for unsupported actions.
- The action button confirms an explicitly selected virtual drone (tap the virtual object, then confirm); does not inspect camera pixels or recognize people. A click on the camera background no longer sends a target-miss request in Arcade. Existing target expiry and score validation are unchanged. This intentionally changes the old one-tap drone flow to a two-tap select/confirm flow.
- Settings > จัดปุ่ม: separate virtual layout, drag, size 60–170%, X/Y, right/left presets, reset one, label switch, existing opacity control. Account-local preferences and shared settings codes use the same normalized data; existing device values are preserved by cloud restore. Older layout remains available separately.
- Default positions tested with four representative HUD sizes (not actual phones). Custom positions can overlap; use reset/preset to resolve. Fullscreen support is browser-dependent.

## API audit
| Location | Finding | Change |
|---|---|---|
| App WebSocket status + fallback effect | Both called GET /state at disconnect | Removed redundant status-handler fetch, retain fallback effect with 3-second polling and one in-flight call |
| HTTP client | Concurrent identical reads of state/team-state/team-stats/cloud-settings could duplicate I/O | Single in-flight promise per endpoint + auth epoch; no stale result cache |
| Arcade actions | Field background taps issued target-miss; weapon and reload controls could repeat while a command was pending | Removed background tap request and serialized Arcade command interactions; unchanged server rules for supported virtual targets |
| Cloud Settings | Manual and automatic saves could overlap; auto-save edited flag stayed set | FIFO per auth epoch, merge consecutive identical pending writes, no automatic replay on failure; clear edited flag on acknowledged matching save |
| Store | Identical normalized cloud prefs wrote a new snapshot | Skip write and preserve updatedAt if unchanged |
| GPS | Serialized location updates/revocation, accuracy and age checks already exist | Preserved; not disabling or weakening GPS or location privacy |
| Team rooms | Existing pending gate and server validation | Preserved |
| WS ping | Existing periodic measured RTT/heartbeat | Preserved; no fabricated ping or ping reduction claims |

Remaining: server still uses a single Mongo snapshot and lobby broadcasts. No real Render load test or real MongoDB timing; full browser runtime and multi-phone WebSocket performance not verified. No changes to human targeting, camera analysis, or weapon overlays in the real-camera view. No guarantee of zero lag.
