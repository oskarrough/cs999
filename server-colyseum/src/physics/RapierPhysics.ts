// Rapier-based physics implementation for server
// Mirrors client physics exactly for deterministic simulation

import RAPIER from '@dimforge/rapier3d-compat'
import {defaultLevel, type JumpPadData, type RampData} from './level'
import type {PhysicsWorld} from './PhysicsWorld'
import {PHYSICS, type PlayerInput, type PlayerPhysicsState, type Vec3} from './types'

interface PlayerData {
	body: RAPIER.RigidBody
}

export class RapierPhysics implements PhysicsWorld {
	private world!: RAPIER.World
	private players = new Map<string, PlayerData>()
	private jumpPadForces = new Map<number, number>() // collider handle -> force
	private jumpPadHits = new Map<string, number>() // player id -> force hit this frame

	async init(): Promise<void> {
		await RAPIER.init()
		this.world = new RAPIER.World({x: 0, y: -PHYSICS.gravity, z: 0})
		this.buildLevel()
		console.log('[RapierPhysics] Initialized with level geometry')
	}

	private buildLevel(): void {
		for (const obj of defaultLevel) {
			switch (obj.type) {
				case 'ground': {
					const bodyDesc = RAPIER.RigidBodyDesc.fixed().setTranslation(
						0,
						obj.y,
						0
					)
					const body = this.world.createRigidBody(bodyDesc)
					const colliderDesc = RAPIER.ColliderDesc.cuboid(
						obj.halfWidth,
						0.25,
						obj.halfDepth
					)
					this.world.createCollider(colliderDesc, body)
					break
				}
				case 'platform': {
					const bodyDesc = RAPIER.RigidBodyDesc.fixed().setTranslation(
						obj.x,
						obj.y,
						obj.z
					)
					const body = this.world.createRigidBody(bodyDesc)
					const colliderDesc = RAPIER.ColliderDesc.cuboid(
						obj.w / 2,
						obj.h / 2,
						obj.d / 2
					)
					this.world.createCollider(colliderDesc, body)
					break
				}
				case 'ramp': {
					this.createRamp(obj)
					break
				}
				case 'jumppad': {
					this.createJumpPad(obj)
					break
				}
			}
		}
	}

	private createRamp(ramp: RampData): void {
		// Create box geometry vertices (same as THREE.BoxGeometry)
		const hw = ramp.w / 2
		const hh = ramp.h / 2
		const hd = ramp.d / 2

		// Box vertices (8 corners)
		const vertices = [
			// Front face
			-hw, -hh, hd,
			hw, -hh, hd,
			hw, hh, hd,
			-hw, hh, hd,
			// Back face
			-hw, -hh, -hd,
			-hw, hh, -hd,
			hw, hh, -hd,
			hw, -hh, -hd,
			// Top face
			-hw, hh, -hd,
			-hw, hh, hd,
			hw, hh, hd,
			hw, hh, -hd,
			// Bottom face
			-hw, -hh, -hd,
			hw, -hh, -hd,
			hw, -hh, hd,
			-hw, -hh, hd,
			// Right face
			hw, -hh, -hd,
			hw, hh, -hd,
			hw, hh, hd,
			hw, -hh, hd,
			// Left face
			-hw, -hh, -hd,
			-hw, -hh, hd,
			-hw, hh, hd,
			-hw, hh, -hd
		]

		// Box indices (2 triangles per face, 6 faces)
		const indices = [
			0, 1, 2, 0, 2, 3, // front
			4, 5, 6, 4, 6, 7, // back
			8, 9, 10, 8, 10, 11, // top
			12, 13, 14, 12, 14, 15, // bottom
			16, 17, 18, 16, 18, 19, // right
			20, 21, 22, 20, 22, 23 // left
		]

		// Rotate vertices by euler angles (rotX, 0, rotZ)
		// Using quaternion rotation to match THREE.js behavior
		const quat = this.eulerToQuat(ramp.rotX, 0, ramp.rotZ)
		const rotatedVertices = new Float32Array(vertices.length)

		for (let i = 0; i < vertices.length; i += 3) {
			const v = this.rotateByQuat(
				{x: vertices[i], y: vertices[i + 1], z: vertices[i + 2]},
				quat
			)
			rotatedVertices[i] = v.x
			rotatedVertices[i + 1] = v.y
			rotatedVertices[i + 2] = v.z
		}

		const bodyDesc = RAPIER.RigidBodyDesc.fixed().setTranslation(
			ramp.x,
			ramp.y,
			ramp.z
		)
		const body = this.world.createRigidBody(bodyDesc)
		const colliderDesc = RAPIER.ColliderDesc.trimesh(
			rotatedVertices,
			new Uint32Array(indices)
		)
		this.world.createCollider(colliderDesc, body)
	}

	private createJumpPad(pad: JumpPadData): void {
		const bodyDesc = RAPIER.RigidBodyDesc.fixed().setTranslation(
			pad.x,
			pad.y,
			pad.z
		)
		const body = this.world.createRigidBody(bodyDesc)
		const colliderDesc = RAPIER.ColliderDesc.cylinder(0.15, 1).setSensor(true)
		const collider = this.world.createCollider(colliderDesc, body)
		this.jumpPadForces.set(collider.handle, pad.force)
	}

	// Euler to quaternion conversion (XYZ order like THREE.js default)
	private eulerToQuat(
		x: number,
		y: number,
		z: number
	): {x: number; y: number; z: number; w: number} {
		const c1 = Math.cos(x / 2)
		const c2 = Math.cos(y / 2)
		const c3 = Math.cos(z / 2)
		const s1 = Math.sin(x / 2)
		const s2 = Math.sin(y / 2)
		const s3 = Math.sin(z / 2)

		return {
			x: s1 * c2 * c3 + c1 * s2 * s3,
			y: c1 * s2 * c3 - s1 * c2 * s3,
			z: c1 * c2 * s3 + s1 * s2 * c3,
			w: c1 * c2 * c3 - s1 * s2 * s3
		}
	}

	// Rotate vector by quaternion
	private rotateByQuat(
		v: Vec3,
		q: {x: number; y: number; z: number; w: number}
	): Vec3 {
		const qx = q.x,
			qy = q.y,
			qz = q.z,
			qw = q.w
		const ix = qw * v.x + qy * v.z - qz * v.y
		const iy = qw * v.y + qz * v.x - qx * v.z
		const iz = qw * v.z + qx * v.y - qy * v.x
		const iw = -qx * v.x - qy * v.y - qz * v.z

		return {
			x: ix * qw + iw * -qx + iy * -qz - iz * -qy,
			y: iy * qw + iw * -qy + iz * -qx - ix * -qz,
			z: iz * qw + iw * -qz + ix * -qy - iy * -qx
		}
	}

	createPlayer(id: string, position: Vec3): void {
		const bodyDesc = RAPIER.RigidBodyDesc.dynamic()
			.setTranslation(position.x, position.y, position.z)
			.setLinearDamping(0)
			.setAngularDamping(0)
			.lockRotations()

		const body = this.world.createRigidBody(bodyDesc)
		const colliderDesc = RAPIER.ColliderDesc.cuboid(
			PHYSICS.playerHalfWidth,
			PHYSICS.playerHalfHeight,
			PHYSICS.playerHalfDepth
		)
			.setFriction(0)
			.setRestitution(0)

		this.world.createCollider(colliderDesc, body)
		this.players.set(id, {body})
	}

	removePlayer(id: string): void {
		const player = this.players.get(id)
		if (player) {
			this.world.removeRigidBody(player.body)
			this.players.delete(id)
		}
		this.jumpPadHits.delete(id)
	}

	getPlayerState(id: string): PlayerPhysicsState | null {
		const player = this.players.get(id)
		if (!player) return null

		const pos = player.body.translation()
		const vel = player.body.linvel()

		// Ground check via raycast (same as client)
		const rayOrigin = {x: pos.x, y: pos.y, z: pos.z}
		const rayDir = {x: 0, y: -1, z: 0}
		const ray = new RAPIER.Ray(rayOrigin, rayDir)
		const hit = this.world.castRay(ray, 0.6, true)
		const isGrounded = hit !== null

		return {
			position: {x: pos.x, y: pos.y, z: pos.z},
			velocity: {x: vel.x, y: vel.y, z: vel.z},
			isGrounded
		}
	}

	setPlayerPosition(id: string, position: Vec3): void {
		const player = this.players.get(id)
		if (player) {
			player.body.setTranslation(position, true)
			player.body.setLinvel({x: 0, y: 0, z: 0}, true)
		}
	}

	stepPlayer(id: string, input: PlayerInput | null, _delta: number): void {
		const player = this.players.get(id)
		if (!player) return

		// Use fixed timestep for deterministic physics (ignore variable delta)
		const dt = PHYSICS.fixedDt

		const vel = player.body.linvel()
		const pos = player.body.translation()

		// Ground check
		const ray = new RAPIER.Ray({x: pos.x, y: pos.y, z: pos.z}, {x: 0, y: -1, z: 0})
		const hit = this.world.castRay(ray, 0.6, true)
		const isGrounded = hit !== null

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

		let newVelX = vel.x
		let newVelY = vel.y
		let newVelZ = vel.z

		if (isGrounded) {
			// Ground friction
			const speed = Math.sqrt(vel.x * vel.x + vel.z * vel.z)
			if (speed > 0) {
				const drop = speed * PHYSICS.friction * dt
				const newSpeed = Math.max(speed - drop, 0) / speed
				newVelX *= newSpeed
				newVelZ *= newSpeed
			}

			// Ground acceleration
			if (wishLen > 0) {
				const currentSpeed = newVelX * wishX + newVelZ * wishZ
				const addSpeed = PHYSICS.maxSpeed - currentSpeed
				if (addSpeed > 0) {
					const accelSpeed = Math.min(
						PHYSICS.groundAccel * dt * PHYSICS.maxSpeed,
						addSpeed
					)
					newVelX += wishX * accelSpeed
					newVelZ += wishZ * accelSpeed
				}
			}

			// Jump - simple auto-bhop: grounded + space = jump
			if (input?.jump) {
				newVelY = PHYSICS.jumpVelocity
			}
		} else {
			// Air acceleration (strafe-jumping)
			if (wishLen > 0) {
				const currentSpeed = newVelX * wishX + newVelZ * wishZ
				const addSpeed = PHYSICS.maxSpeed - currentSpeed
				if (addSpeed > 0) {
					const accelSpeed = Math.min(
						PHYSICS.airAccel * dt * PHYSICS.maxSpeed,
						addSpeed
					)
					newVelX += wishX * accelSpeed
					newVelZ += wishZ * accelSpeed
				}
			}
		}

		player.body.setLinvel({x: newVelX, y: newVelY, z: newVelZ}, true)
	}

	step(delta: number): void {
		// Clear jump pad hits from previous frame
		this.jumpPadHits.clear()

		// Check jump pad intersections before stepping
		for (const [id, player] of this.players) {
			const collider = player.body.collider(0)
			if (!collider) continue

			this.world.intersectionPairsWith(collider, (otherCollider) => {
				const force = this.jumpPadForces.get(otherCollider.handle)
				if (force !== undefined) {
					this.jumpPadHits.set(id, force)
				}
			})
		}

		// Apply jump pad forces
		for (const [id, force] of this.jumpPadHits) {
			const player = this.players.get(id)
			if (player) {
				const vel = player.body.linvel()
				player.body.setLinvel({x: vel.x, y: force, z: vel.z}, true)
			}
		}

		// Step the physics world
		this.world.step()
	}

	getJumpPadHit(id: string): number | null {
		return this.jumpPadHits.get(id) ?? null
	}
}
