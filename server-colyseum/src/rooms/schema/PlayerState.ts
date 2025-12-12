import {Schema, type} from '@colyseus/schema'

export class Vector3 extends Schema {
	@type('float32') x: number = 0
	@type('float32') y: number = 0
	@type('float32') z: number = 0
}

export class PlayerState extends Schema {
	// Position (server authoritative)
	@type(Vector3) position = new Vector3()

	// Velocity (for client interpolation)
	@type(Vector3) velocity = new Vector3()

	// Rotation
	@type('float32') yaw: number = 0
	@type('float32') pitch: number = 0

	// Grounded state (for animations later)
	@type('boolean') isGrounded: boolean = true

	// Player display name
	@type('string') name: string = ''

	// Player number for identification
	@type('uint8') playerIndex: number = 0
}
