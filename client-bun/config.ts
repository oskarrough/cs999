// All tweakable parameters - single source of truth

// Collision groups (16-bit membership << 16 | 16-bit filter)
export const CollisionGroups = {
	PLAYER: 0x0001,
	TERRAIN: 0x0002,
	PROJECTILE: 0x0004,
	ENEMY: 0x0008
} as const

// Pre-computed collision masks
export const CollisionMasks = {
	// Player collides with terrain
	player: (CollisionGroups.PLAYER << 16) | CollisionGroups.TERRAIN,
	// Terrain collides with player and projectiles
	terrain:
		(CollisionGroups.TERRAIN << 16) |
		(CollisionGroups.PLAYER | CollisionGroups.PROJECTILE),
	// Player projectile collides with terrain and enemies
	playerProjectile:
		(CollisionGroups.PROJECTILE << 16) |
		(CollisionGroups.TERRAIN | CollisionGroups.ENEMY),
	// Enemy projectile collides with terrain and player
	enemyProjectile:
		(CollisionGroups.PROJECTILE << 16) |
		(CollisionGroups.TERRAIN | CollisionGroups.PLAYER)
} as const

export const config = {
	movement: {
		groundAccel: 50,
		airAccel: 12,
		friction: 8,
		maxSpeed: 10,
		jumpVelocity: 10,
		fixedDt: 1 / 60 // Fixed timestep for deterministic sync (60Hz)
	},
	camera: {
		distance: 5,
		height: 2,
		sensitivity: 0.002,
		lookPastDist: 3, // How far past player camera looks
		lookAbove: 1.5 // How far above player camera looks
	},
	visuals: {
		skyColor: 0x87ceeb,
		playerColor: 0xff6b35,
		groundColor: 0x3d8c40
	},
	audio: {
		jumpVolume: 0.5,
		stepVolume: 0.3,
		stepRate: 1.5
	},
	projectile: {
		speed: 20,
		radius: 0.15,
		lifetime: 5,
		cooldown: 0.2,
		bounce: false // If true, projectile bounces off surfaces instead of destroying on impact
	},
	network: {
		interpolationSpeed: 15, // Higher = snappier remote player catch-up
		reconciliationThreshold: 0.1, // Blend towards server when drift exceeds this
		snapThreshold: 2.0 // Hard teleport to server pos when drift exceeds this
	}
}
