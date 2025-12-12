# CS999 Game Builder Docs

## Quick Start

```bash
bun install
bun start        # http://localhost:3000
```

## Controls

| Key | Play Mode | Edit Mode |
|-----|-----------|-----------|
| Tab | Enter edit | Enter play |
| WASD | Move | - |
| Space | Jump | - |
| Mouse | Look | - |
| Click | - | Place / Select |
| Delete | - | Remove object |
| G | - | Translate mode |
| R | - | Rotate mode |
| S | - | Scale mode |

## Architecture

```
cs999/
├── game.ts      # Main game loop, physics, config
├── editor.ts    # Tweakpane UI, edit mode, gizmos
├── parkour.ts   # Object factories, level serialization
├── index.ts     # Bun server + level API
├── index.html   # Entry HTML
└── levels/      # Saved JSON levels
```

## Config Object

All tweakable parameters live in `game.ts`:

```ts
export const config = {
  movement: { groundAccel, airAccel, friction, maxSpeed, jumpVelocity },
  camera: { distance, height, sensitivity },
  visuals: { skyColor, playerColor, groundColor },
  audio: { jumpVolume, stepVolume, stepRate }
}
```

These are bound to Tweakpane in edit mode for real-time tweaking.

## Object Types

| Type | Description | Factory |
|------|-------------|---------|
| Platform | Static box collider | `createPlatform(world, RAPIER, scene, x, y, z, w, h, d, color)` |
| Ramp | Rotated trimesh collider | `createRamp(world, RAPIER, scene, x, y, z, w, h, d, rotX, rotZ, color)` |
| JumpPad | Sensor that applies upward force | `createJumpPad(world, RAPIER, scene, x, y, z, force)` |
| SpawnPoint | Visual marker only | `createSpawnPoint(scene, x, y, z)` |

All factories return `EditorObject` and push to `editorObjects[]` array.

## Level Format

```json
{
  "name": "my-level",
  "globals": {
    "gravity": -9.81,
    "jumpVelocity": 7,
    "groundAccel": 30,
    "airAccel": 8,
    "maxSpeed": 6,
    "skyColor": "#87ceeb"
  },
  "objects": [
    { "id": "platform-1", "type": "platform", "position": [0, 2, 5], "scale": [4, 0.5, 4], "color": "#666666" },
    { "id": "jumppad-1", "type": "jumppad", "position": [5, 0, 0], "force": 15 }
  ],
  "spawnPoint": [0, 1, 0]
}
```

## API Routes

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/levels` | List all level names |
| GET | `/api/levels/:name` | Load level JSON |
| POST | `/api/levels/:name` | Save level JSON |
| DELETE | `/api/levels/:name` | Delete level |

## Adding New Object Types

1. Add type to `EditorObject.type` union in `parkour.ts`
2. Create factory function (e.g., `createMyObject`)
3. Add case in `placeObject()` in `editor.ts`
4. Add ghost mesh geometry in `createGhostMesh()`
5. Add to placement dropdown options
6. Handle in `loadLevel()` switch

## Key Files

### game.ts
- `config` - runtime-tweakable parameters
- `editMode` - toggle for edit mode
- `animate()` - main game loop
- Exports: `scene`, `camera`, `renderer`, `world`, `playerBody`, `player`, `ground`

### editor.ts
- `initEditor()` - setup transform controls + event listeners
- `toggleEditMode()` - Tab key handler
- `selectObject()` / `deselectObject()` - selection state
- `saveLevel()` / `loadLevel()` - API calls

### parkour.ts
- `editorObjects[]` - all placed objects
- `createPlatform/Ramp/JumpPad/SpawnPoint` - factories
- `removeObject()` - cleanup mesh + physics
- `serializeLevel()` / `clearLevel()` - serialization

## Multiplayer

### Architecture

```
client-bun/                     server-colyseum/
├── nodes/network.ts            ├── src/rooms/MyRoom.ts
├── nodes/remotePlayers.ts      └── src/rooms/schema/PlayerState.ts
└── scenes/main.ts
```

- **Server**: Colyseus room running physics at 60fps, state sync at 30fps
- **Client**: Full client-side prediction with RAPIER physics, server reconciliation

### Running Multiplayer

```bash
# Terminal 1: Start Colyseus server
cd server-colyseum && bun dev    # ws://localhost:2567

# Terminal 2: Start client
cd client-bun && bun start       # http://localhost:3000
```

### Latency Handling

| Technique | File | Purpose |
|-----------|------|---------|
| Client-side prediction | `nodes/player.ts` | Local player moves instantly without waiting for server |
| Server reconciliation | `scenes/main.ts` | Blends client position towards server when drift > 0.1 units |
| Velocity extrapolation | `nodes/remotePlayers.ts` | Predicts remote player positions between server updates |
| Linear interpolation | `nodes/remotePlayers.ts` | Smooths remote player movement at `INTERPOLATION_SPEED` |

### Tuning Parameters

| Parameter | Location | Default | Effect |
|-----------|----------|---------|--------|
| `INTERPOLATION_SPEED` | `remotePlayers.ts` | 15 | Higher = snappier remote player catch-up |
| Reconciliation threshold | `main.ts` | 0.1 | Lower = tighter server authority |
| Snap threshold | `main.ts` | 2.0 | Distance before hard teleport to server pos |
| `setPatchRate()` | `MyRoom.ts` | 33ms (30fps) | State sync frequency |

### Testing Latency

Add to `server-colyseum/src/app.config.ts`:
```ts
gameServer.simulateLatency(200) // 200ms round-trip
```

A test bot spawns automatically and moves in a figure-8 pattern for observing interpolation quality.

### Network Messages

| Message | Direction | Payload |
|---------|-----------|---------|
| `input` | Client → Server | `{ w, a, s, d, jump, yaw, pitch, seq }` |
| State sync | Server → Client | Colyseus schema patches (position, velocity, yaw, pitch, isGrounded) |

### Server Physics

The server runs full Rapier physics to match the client exactly. This ensures proper collision detection on platforms, ramps, and jump pads.

```
server-colyseum/src/physics/
├── index.ts          # Exports + USE_RAPIER toggle
├── types.ts          # Shared physics constants (PHYSICS object)
├── PhysicsWorld.ts   # Abstract interface
├── RapierPhysics.ts  # Full Rapier implementation
├── ManualPhysics.ts  # Fallback (ground-only, no platforms)
└── level.ts          # Level geometry data (mirrors buildParkour)
```

**Switching physics implementations:**

```typescript
// server-colyseum/src/physics/index.ts
export const USE_RAPIER = true   // Rapier with full level geometry
export const USE_RAPIER = false  // Manual physics (Y=0.5 ground only)
```

**Why server-side Rapier?**

| Problem (Manual) | Solution (Rapier) |
|------------------|-------------------|
| Ground check was `y <= 0.5` only | Raycast detects all surfaces |
| No platform collision on server | Full collider geometry |
| Jump pads didn't work server-side | Sensor colliders with force |
| Client/server physics diverged | Identical simulation |

**Physics constants** are defined once in `server-colyseum/src/physics/types.ts`:

```typescript
export const PHYSICS = {
  groundAccel: 20,
  airAccel: 8,
  friction: 6,
  maxSpeed: 6,
  jumpVelocity: 7,
  gravity: 9.81,
  playerHalfWidth: 0.4,
  playerHalfHeight: 0.5,
  playerHalfDepth: 0.4
}
```

**Level geometry** in `level.ts` must stay in sync with `client-bun/levels.ts:buildParkour()`. When adding new platforms/ramps, update both files.
