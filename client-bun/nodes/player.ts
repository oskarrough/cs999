import RAPIER from '@dimforge/rapier3d-compat'
import * as THREE from 'three'
import {config} from '../config'
import {footstepsDirt, jumpSounds, landingSounds} from '../sounds'
import {getWishDirection, isJumpPressed, yaw} from './input'

// Player state
let world: RAPIER.World
let playerBody: RAPIER.RigidBody
let playerMesh: THREE.Mesh

// Movement state
let isGrounded = false
let wasGrounded = false
let stepTimer = 0

export function createPlayer(
	rapierWorld: RAPIER.World,
	RAPIER: typeof import('@dimforge/rapier3d-compat'),
	scene: THREE.Scene
): {body: RAPIER.RigidBody; mesh: THREE.Mesh} {
	world = rapierWorld

	// Player physics body
	const playerBodyDesc = RAPIER.RigidBodyDesc.dynamic()
		.setTranslation(0, 2, 0)
		.setLinearDamping(0)
		.setAngularDamping(0)
		.lockRotations()
	playerBody = world.createRigidBody(playerBodyDesc)
	const playerColliderDesc = RAPIER.ColliderDesc.cuboid(0.4, 0.5, 0.4)
		.setFriction(0)
		.setRestitution(0)
	world.createCollider(playerColliderDesc, playerBody)

	// Player mesh (visible in third-person)
	const playerGeometry = new THREE.BoxGeometry(0.8, 1, 0.8)
	const playerMaterial = new THREE.MeshStandardMaterial({
		color: config.visuals.playerColor
	})
	playerMesh = new THREE.Mesh(playerGeometry, playerMaterial)
	playerMesh.castShadow = true
	scene.add(playerMesh)

	return {body: playerBody, mesh: playerMesh}
}

export function updatePlayer(
	delta: number,
	editMode: boolean
): {
	position: THREE.Vector3
	velocity: {x: number; y: number; z: number}
} {
	const vel = playerBody.linvel()
	const pos = playerBody.translation()

	// Ground check via raycast
	const rayOrigin = {x: pos.x, y: pos.y, z: pos.z}
	const rayDir = {x: 0, y: -1, z: 0}
	const rayHit = world.castRay(
		new RAPIER.Ray(rayOrigin, rayDir),
		0.6, // player half-height + margin
		true
	)
	wasGrounded = isGrounded
	isGrounded = rayHit !== null

	// Landing sound
	if (isGrounded && !wasGrounded && vel.y < -2) {
		landingSounds.play()
	}

	// Get wish direction from input
	const {wishX, wishZ, wishLen} = getWishDirection(editMode)

	let newVelX = vel.x
	let newVelY = vel.y
	let newVelZ = vel.z

	if (isGrounded) {
		// === GROUND MOVEMENT ===

		// Friction
		const speed = Math.sqrt(vel.x * vel.x + vel.z * vel.z)
		if (speed > 0) {
			const drop = speed * config.movement.friction * delta
			const newSpeed = Math.max(speed - drop, 0) / speed
			newVelX *= newSpeed
			newVelZ *= newSpeed
		}

		// Quake acceleration
		if (wishLen > 0) {
			const currentSpeed = newVelX * wishX + newVelZ * wishZ
			const addSpeed = config.movement.maxSpeed - currentSpeed
			if (addSpeed > 0) {
				const accelSpeed = Math.min(
					config.movement.groundAccel * delta * config.movement.maxSpeed,
					addSpeed
				)
				newVelX += wishX * accelSpeed
				newVelZ += wishZ * accelSpeed
			}
		}

		// Jump - simple: grounded + space = jump (auto-bhop when holding)
		if (isJumpPressed()) {
			newVelY = config.movement.jumpVelocity
			jumpSounds.play()
		}

		// Footsteps
		if (wishLen > 0 && newVelY <= 0.1) {
			stepTimer += delta
			if (stepTimer > 0.25) {
				footstepsDirt.play()
				stepTimer = 0
			}
		} else {
			stepTimer = 0
		}
	} else {
		// === AIR MOVEMENT (strafe-jumping) ===

		// Quake air acceleration - same formula, lower accel
		if (wishLen > 0) {
			const currentSpeed = newVelX * wishX + newVelZ * wishZ
			const addSpeed = config.movement.maxSpeed - currentSpeed
			if (addSpeed > 0) {
				const accelSpeed = Math.min(
					config.movement.airAccel * delta * config.movement.maxSpeed,
					addSpeed
				)
				newVelX += wishX * accelSpeed
				newVelZ += wishZ * accelSpeed
			}
		}
	}

	// Apply velocity
	playerBody.setLinvel({x: newVelX, y: newVelY, z: newVelZ}, true)

	// Sync mesh with physics
	const newPos = playerBody.translation()
	playerMesh.position.set(newPos.x, newPos.y, newPos.z)
	playerMesh.rotation.y = yaw

	return {
		position: playerMesh.position,
		velocity: playerBody.linvel()
	}
}

export function getPlayerBody(): RAPIER.RigidBody {
	return playerBody
}

export function getPlayerMesh(): THREE.Mesh {
	return playerMesh
}

export function resetPlayerVelocity() {
	playerBody.setLinvel({x: 0, y: 0, z: 0}, true)
}
