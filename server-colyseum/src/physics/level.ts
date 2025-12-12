// Level geometry data - shared between physics implementations
// No THREE.js or rendering code - pure data

export interface PlatformData {
	type: 'platform'
	x: number
	y: number
	z: number
	w: number
	h: number
	d: number
}

export interface RampData {
	type: 'ramp'
	x: number
	y: number
	z: number
	w: number
	h: number
	d: number
	rotX: number
	rotZ: number
}

export interface JumpPadData {
	type: 'jumppad'
	x: number
	y: number
	z: number
	force: number
}

export interface GroundData {
	type: 'ground'
	y: number
	halfWidth: number
	halfDepth: number
}

export type LevelObject = PlatformData | RampData | JumpPadData | GroundData

// Default parkour level - mirrors client-bun/levels.ts buildParkour()
export const defaultLevel: LevelObject[] = [
	// Ground plane
	{type: 'ground', y: -0.25, halfWidth: 80, halfDepth: 80},

	// Starting area - low stepping stones
	{type: 'platform', x: -5, y: 0.5, z: -5, w: 3, h: 0.3, d: 3},
	{type: 'platform', x: -8, y: 1.2, z: -5, w: 2.5, h: 0.3, d: 2.5},
	{type: 'platform', x: -11, y: 2, z: -5, w: 2, h: 0.3, d: 2},

	// Ramp leading up from ground
	{type: 'ramp', x: 5, y: 1, z: 0, w: 4, h: 0.3, d: 6, rotX: -0.3, rotZ: 0},

	// Mid-height platforms - strafe jumping practice
	{type: 'platform', x: 8, y: 2.5, z: 0, w: 3, h: 0.3, d: 3},
	{type: 'platform', x: 12, y: 3, z: 3, w: 2.5, h: 0.3, d: 2.5},
	{type: 'platform', x: 15, y: 3.5, z: 0, w: 2, h: 0.3, d: 2},
	{type: 'platform', x: 18, y: 4, z: -2, w: 2, h: 0.3, d: 2},

	// Tower climb - vertical challenge
	{type: 'platform', x: -12, y: 3, z: 5, w: 2, h: 0.3, d: 2},
	{type: 'platform', x: -10, y: 4.5, z: 7, w: 1.8, h: 0.3, d: 1.8},
	{type: 'platform', x: -12, y: 6, z: 9, w: 1.5, h: 0.3, d: 1.5},
	{type: 'platform', x: -10, y: 7.5, z: 11, w: 1.5, h: 0.3, d: 1.5},
	{type: 'platform', x: -11, y: 9, z: 13, w: 3, h: 0.3, d: 3},

	// Pillars to jump on top of
	{type: 'platform', x: 0, y: 1.5, z: 10, w: 1.5, h: 3, d: 1.5},
	{type: 'platform', x: 3, y: 2, z: 12, w: 1.5, h: 4, d: 1.5},
	{type: 'platform', x: -2, y: 2.5, z: 13, w: 1.5, h: 5, d: 1.5},
	{type: 'platform', x: 1, y: 3, z: 15, w: 2, h: 0.3, d: 2},

	// Long jump challenge
	{type: 'platform', x: 10, y: 1, z: -10, w: 4, h: 0.3, d: 4},
	{type: 'platform', x: 17, y: 1.2, z: -10, w: 2, h: 0.3, d: 2},
	{type: 'platform', x: 22, y: 1.4, z: -10, w: 2, h: 0.3, d: 2},
	{type: 'platform', x: 28, y: 1.6, z: -10, w: 3, h: 0.3, d: 3},

	// Zigzag precision path
	{type: 'platform', x: -5, y: 1, z: 8, w: 2, h: 0.3, d: 2},
	{type: 'platform', x: -3, y: 1.5, z: 5, w: 1.8, h: 0.3, d: 1.8},
	{type: 'platform', x: -6, y: 2, z: 3, w: 1.5, h: 0.3, d: 1.5},
	{type: 'platform', x: -4, y: 2.5, z: 1, w: 1.5, h: 0.3, d: 1.5},

	// Speed ramp for bhop practice
	{type: 'ramp', x: -8, y: 0.8, z: -12, w: 6, h: 0.3, d: 3, rotX: 0, rotZ: 0.25},
	{type: 'platform', x: -14, y: 1.5, z: -12, w: 3, h: 0.3, d: 3},

	// Floating island cluster (high skill)
	{type: 'platform', x: 0, y: 5, z: -5, w: 2, h: 0.3, d: 2},
	{type: 'platform', x: -3, y: 5.5, z: -7, w: 1.5, h: 0.3, d: 1.5},
	{type: 'platform', x: 2, y: 6, z: -8, w: 1.5, h: 0.3, d: 1.5},
	{type: 'platform', x: -1, y: 7, z: -10, w: 1.2, h: 0.3, d: 1.2},
	{type: 'platform', x: 0, y: 8, z: -12, w: 2.5, h: 0.3, d: 2.5},

	// Jump pad
	{type: 'jumppad', x: 0, y: 0.15, z: 5, force: 15}
]
