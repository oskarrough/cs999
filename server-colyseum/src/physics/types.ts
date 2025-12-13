// Shared physics types - no external dependencies

export interface Vec3 {
	x: number
	y: number
	z: number
}

export interface PlayerInput {
	w: boolean
	a: boolean
	s: boolean
	d: boolean
	jump: boolean
	yaw: number
	pitch: number
}

export interface PlayerPhysicsState {
	position: Vec3
	velocity: Vec3
	isGrounded: boolean
}

// Physics constants - single source of truth for server
export const PHYSICS = {
	groundAccel: 50,
	airAccel: 12,
	friction: 8,
	maxSpeed: 10,
	jumpVelocity: 10,
	gravity: 9.81,
	// Player dimensions (half-extents for Rapier cuboid)
	playerHalfWidth: 0.4,
	playerHalfHeight: 0.5,
	playerHalfDepth: 0.4,
	// Fixed timestep for deterministic sync (60Hz)
	fixedDt: 1 / 60
} as const
