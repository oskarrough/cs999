# Game Plan

A Quake-like 3D multiplayer sandbox where movement itself is the fun.

## Vision

- **Movement is the game** - it should feel amazing to just run and jump around
- Quake-inspired: fast, momentum-based, skill-expressive movement
- Multiplayer-first experiential sandbox
- Playground for wild ideas: deformable worlds, drawing, portals, physics toys

## Tech Stack

- **Three.js** - rendering
- **Rapier** - physics (via `@dimforge/rapier3d`)
- **Tweakpane** - runtime editor UI
- **Howler.js** - audio
- **Bun** - dev server, bundling (HTML imports)
- Modular TypeScript files (`game.ts`, `editor.ts`, `parkour.ts`)

## Current State

- Three.js scene with ground (40x40 units)
- Rapier physics with locked rotations
- Quake-style movement math (ground accel, air accel, friction)
- Bhop queue and strafe jumping
- Third-person orbiting camera with mouse look
- Jump and footstep sounds (Howler.js)
- Pointer lock for camera control
- Movement relative to camera direction
- **Level Editor** (Tab to toggle) with:
  - Tweakpane parameter tweaking
  - Click-to-place objects
  - Transform gizmos (G/R/S)
  - Save/Load to JSON files
- Parkour playground with platforms, ramps, jumppads

## Next Up

### Quake Movement Polish
- [ ] Speed cap only on ground, not air
- [ ] Surfing on angled surfaces
- [ ] FOV increase with speed
- [ ] Landing audio

### Collectables
- [ ] Spinning coins/orbs
- [ ] Collect sound effect
- [ ] Score/counter display

### HUD
- [ ] Speed display (units/sec)
- [ ] Minimal, non-intrusive design

## Backlog: Wild Ideas

### Malleability
- Deformable terrain (raise/lower ground)
- Player-placed blocks/structures

### Drawing
- Players can draw in 3D space
- Draw paths that become rails/tracks

### Portals
- Linked portal pairs (see-through)
- Momentum-preserving portals

### Multiplayer
- Real-time sync (WebSockets or Supabase)
- See other players moving

### Other
- Grappling hook
- Jetpack/flight
- Time manipulation (slow-mo zones)
- Gravity wells/zones

---

Next: Polish movement feel, add collectables, then HUD.
