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
let wishJump = false
let wasHoldingJump = false
let stepTimer = 0
let landingTimer = 0 // Time since landing, for bhop window
let timeSinceGrounded = 0 // For coyote time
let timeSinceJumpPressed = Infinity // For jump buffering

const COYOTE_TIME = 0.1 // Can still jump this long after leaving ground
const JUMP_BUFFER_TIME = 0.15 // Jump input remembered this long before landing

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

	// Ground check via raycast (works on all platforms)
	const rayOrigin = {x: pos.x, y: pos.y, z: pos.z}
	const rayDir = {x: 0, y: -1, z: 0}
	const rayHit = world.castRay(
		new RAPIER.Ray(rayOrigin, rayDir),
		0.6, // max distance (player half-height + small margin)
		true // solid
	)
	wasGrounded = isGrounded
	isGrounded = rayHit !== null

	// Landing sound - just landed after falling
	if (isGrounded && !wasGrounded && vel.y < -2) {
		landingSounds.play()
	}

	// Track time since landing for bhop window
	if (isGrounded && !wasGrounded) {
		landingTimer = 0
	}
	if (isGrounded) {
		landingTimer += delta
		timeSinceGrounded = 0
	} else {
		timeSinceGrounded += delta
	}

	// Track jump input for buffering
	const jumpPressed = isJumpPressed()
	const jumpJustPressed = jumpPressed && !wasHoldingJump
	if (jumpJustPressed) {
		timeSinceJumpPressed = 0
	} else {
		timeSinceJumpPressed += delta
	}

	// Get wish direction from input
	const {wishX, wishZ, wishLen} = getWishDirection(editMode)

	let newVelX = vel.x
	let newVelY = vel.y
	let newVelZ = vel.z

	if (isGrounded) {
		const speed = Math.sqrt(vel.x * vel.x + vel.z * vel.z)
		const inBhopWindow = landingTimer < config.movement.bhopWindow

		// Ground movement with friction - reduced during bhop window
		if (speed > 0 && !inBhopWindow) {
			const drop = speed * config.movement.friction * delta
			const newSpeed = Math.max(speed - drop, 0) / speed
			newVelX *= newSpeed
			newVelZ *= newSpeed
		}

		// Accelerate on ground - only accelerate up to maxSpeed normally
		// bhopMaxSpeed only prevents clamping, doesn't let you accelerate past maxSpeed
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

		// Jump - with buffering support
		const shouldJump =
			jumpJustPressed || timeSinceJumpPressed < JUMP_BUFFER_TIME
		if (shouldJump && (!wishJump || inBhopWindow)) {
			// Bhop speed boost - add speed when jumping soon after landing
			if (inBhopWindow && wishLen > 0) {
				const currentSpeed = Math.sqrt(newVelX * newVelX + newVelZ * newVelZ)
				const boostAmount =
					config.movement.bhopSpeedBoost * config.movement.maxSpeed
				const newSpeed = Math.min(
					currentSpeed + boostAmount,
					config.movement.bhopMaxSpeed
				)
				if (currentSpeed > 0.1) {
					const speedMult = newSpeed / currentSpeed
					newVelX *= speedMult
					newVelZ *= speedMult
				} else {
					// If barely moving, boost in wish direction
					newVelX += wishX * boostAmount
					newVelZ += wishZ * boostAmount
				}
			}
			newVelY = config.movement.jumpVelocity
			jumpSounds.play()
			wishJump = true
			timeSinceJumpPressed = Infinity // Consume buffered input
		}
		if (!jumpPressed) {
			wishJump = false
		}

		// Footsteps - only when moving on ground and not rising (just jumped)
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
		// Air movement (strafe jumping)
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

		// Coyote time jump - can still jump shortly after leaving ground
		const canCoyoteJump = timeSinceGrounded < COYOTE_TIME
		const shouldJump =
			jumpJustPressed || timeSinceJumpPressed < JUMP_BUFFER_TIME
		if (canCoyoteJump && shouldJump && !wishJump) {
			newVelY = config.movement.jumpVelocity
			jumpSounds.play()
			wishJump = true
			timeSinceGrounded = Infinity // Consume coyote time
			timeSinceJumpPressed = Infinity // Consume buffered input
		}

		// Jump cut - release space while rising to cut jump short
		if (wasHoldingJump && !jumpPressed && newVelY > 0) {
			newVelY *= config.movement.jumpCutMult
		}

		// Extra gravity for snappier jumps
		newVelY -= 9.81 * (config.movement.gravityMult - 1) * delta

		// Reset jump queue when in air
		if (!jumpPressed) {
			wishJump = false
		}
	}

	// Apply velocity
	playerBody.setLinvel({x: newVelX, y: newVelY, z: newVelZ}, true)

	// Track jump key state for next frame
	wasHoldingJump = jumpPressed

	// Sync mesh with physics
	const newPos = playerBody.translation()
	playerMesh.position.set(newPos.x, newPos.y, newPos.z)

	// Rotate player mesh to face movement direction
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
