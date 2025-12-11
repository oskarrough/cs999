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
  movement: { groundAccel, airAccel, friction, maxSpeed, jumpVelocity, gravityMult },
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
