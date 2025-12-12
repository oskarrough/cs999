// Manual physics implementation - the original simple physics
// Kept as fallback option if Rapier causes issues

import type {PhysicsWorld} from './PhysicsWorld'
import {PHYSICS, type PlayerInput, type PlayerPhysicsState, type Vec3} from './types'

interface PlayerData {
	position: Vec3
	velocity: Vec3
}

export class ManualPhysics implements PhysicsWorld {
	private players = new Map<string, PlayerData>()

	async init(): Promise<void> {
		console.log('[ManualPhysics] Initialized (no level geometry - Y=0.5 ground only)')
	}

	createPlayer(id: string, position: Vec3): void {
		this.players.set(id, {
			position: {...position},
			velocity: {x: 0, y: 0, z: 0}
		})
	}

	removePlayer(id: string): void {
		this.players.delete(id)
	}

	getPlayerState(id: string): PlayerPhysicsState | null {
		const player = this.players.get(id)
		if (!player) return null

		// Simple ground check (Y <= 0.5)
		const isGrounded = player.position.y <= 0.5

		return {
			position: {...player.position},
			velocity: {...player.velocity},
			isGrounded
		}
	}

	setPlayerPosition(id: string, position: Vec3): void {
		const player = this.players.get(id)
		if (player) {
			player.position = {...position}
			player.velocity = {x: 0, y: 0, z: 0}
		}
	}

	stepPlayer(id: string, input: PlayerInput | null, delta: number): void {
		const player = this.players.get(id)
		if (!player) return

		let velX = player.velocity.x
		let velY = player.velocity.y
		let velZ = player.velocity.z

		// Simple ground check (y <= 0.5 is ground)
		const isGrounded = player.position.y <= 0.5

		// Calculate wish direction from input
		let wishX = 0
		let wishZ = 0
		if (input) {
			let inputX = 0
			let inputZ = 0
			if (input.w) inputZ = 1
			if (input.s) inputZ = -1
			if (input.a) inputX = -1
			if (input.d) inputX = 1

			const inputLen = Math.sqrt(inputX * inputX + inputZ * inputZ)
			if (inputLen > 0) {
				inputX /= inputLen
				inputZ /= inputLen

				// Rotate by yaw
				const sinYaw = Math.sin(input.yaw)
				const cosYaw = Math.cos(input.yaw)
				wishX = sinYaw * inputZ - cosYaw * inputX
				wishZ = cosYaw * inputZ + sinYaw * inputX
			}
		}
		const wishLen = Math.sqrt(wishX * wishX + wishZ * wishZ)

		if (isGrounded) {
			// Ground friction
			const speed = Math.sqrt(velX * velX + velZ * velZ)
			if (speed > 0) {
				const drop = speed * PHYSICS.friction * delta
				const newSpeed = Math.max(speed - drop, 0) / speed
				velX *= newSpeed
				velZ *= newSpeed
			}

			// Ground acceleration
			if (wishLen > 0) {
				const currentSpeed = velX * wishX + velZ * wishZ
				const addSpeed = PHYSICS.maxSpeed - currentSpeed
				if (addSpeed > 0) {
					const accelSpeed = Math.min(
						PHYSICS.groundAccel * delta * PHYSICS.maxSpeed,
						addSpeed
					)
					velX += wishX * accelSpeed
					velZ += wishZ * accelSpeed
				}
			}

			// Jump - simple auto-bhop
			if (input?.jump) {
				velY = PHYSICS.jumpVelocity
			}
		} else {
			// Air acceleration
			if (wishLen > 0) {
				const currentSpeed = velX * wishX + velZ * wishZ
				const addSpeed = PHYSICS.maxSpeed - currentSpeed
				if (addSpeed > 0) {
					const accelSpeed = Math.min(
						PHYSICS.airAccel * delta * PHYSICS.maxSpeed,
						addSpeed
					)
					velX += wishX * accelSpeed
					velZ += wishZ * accelSpeed
				}
			}

			// Gravity (standard, no multiplier)
			velY -= PHYSICS.gravity * delta
		}

		// Update position
		player.position.x += velX * delta
		player.position.y += velY * delta
		player.position.z += velZ * delta

		// Simple ground collision
		if (player.position.y < 0.5) {
			player.position.y = 0.5
			velY = 0
		}

		// Store velocity
		player.velocity.x = velX
		player.velocity.y = velY
		player.velocity.z = velZ
	}

	step(_delta: number): void {
		// No world step needed for manual physics
	}

	getJumpPadHit(_id: string): number | null {
		// Manual physics doesn't support jump pads
		return null
	}
}
