// Abstract interface for physics implementations
// Allows switching between Rapier and manual physics

import type {PlayerInput, PlayerPhysicsState, Vec3} from './types'

export interface PhysicsWorld {
	// Initialize the physics world (async for WASM loading)
	init(): Promise<void>

	// Create a player physics body, returns a handle/id
	createPlayer(id: string, position: Vec3): void

	// Remove a player
	removePlayer(id: string): void

	// Get player state (position, velocity, grounded)
	getPlayerState(id: string): PlayerPhysicsState | null

	// Set player position directly (for teleports/respawns)
	setPlayerPosition(id: string, position: Vec3): void

	// Apply player input and simulate one frame
	// delta is in seconds
	stepPlayer(id: string, input: PlayerInput | null, delta: number): void

	// Step the entire physics world
	step(delta: number): void

	// Check if a jump pad was hit, returns force or null
	getJumpPadHit(id: string): number | null
}
