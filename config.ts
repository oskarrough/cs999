// All tweakable parameters - single source of truth
export const config = {
	movement: {
		groundAccel: 20,
		airAccel: 8,
		friction: 6,
		maxSpeed: 4,
		jumpVelocity: 7,
		jumpCutMult: 0.5,
		gravityMult: 1.4,
		// Bhop settings
		bhopSpeedBoost: 0.25, // Speed gained per successful bhop (as multiplier of maxSpeed)
		bhopMaxSpeed: 12, // Cap for bhop speed
		bhopWindow: 0.15 // Seconds after landing where jump preserves momentum
	},
	camera: {
		distance: 5,
		height: 2,
		sensitivity: 0.002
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
	}
}
