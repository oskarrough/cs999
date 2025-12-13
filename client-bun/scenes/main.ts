import RAPIER from '@dimforge/rapier3d-compat'
import * as THREE from 'three'
import {config} from '../config'
import {buildParkour} from '../levels'
import {createCamera, updateCamera} from '../nodes/camera'
import {createGround} from '../nodes/ground'
import {initHUD, updateHUD} from '../nodes/hud'
import {
	consumeShootPress,
	getAimDirection,
	initInput,
	isShootHeld,
	keys,
	pitch,
	yaw
} from '../nodes/input'
import {jumpPadForces} from '../nodes/jumppad'
import {
	connect,
	getServerState,
	isConnected,
	remotePlayers,
	sendInput,
	setNetworkCallbacks
} from '../nodes/network'
import {createPlayer, updatePlayer} from '../nodes/player'
import {
	handleCollisionEvent,
	spawnProjectile,
	updateProjectiles
} from '../nodes/projectile'
import {
	createRemotePlayerMesh,
	removeRemotePlayerMesh,
	updateAllRemotePlayers
} from '../nodes/remotePlayers'
import {grasslandAmbience, jumpSounds, shootSounds} from '../sounds'
import {initEditor} from './editor'

// Game state
export let editMode = false

export function setEditMode(enabled: boolean) {
	editMode = enabled
}

// Initialize WASM
await RAPIER.init({})

// Physics world
const gravity = {x: 0, y: -9.81, z: 0}
export const world = new RAPIER.World(gravity)

// Event queue for collision detection
const eventQueue = new RAPIER.EventQueue(true)

// Scene setup
export const scene = new THREE.Scene()
scene.background = new THREE.Color(config.visuals.skyColor)

// Create camera
export const camera = createCamera()

// Renderer
export const renderer = new THREE.WebGLRenderer({antialias: true})
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.shadowMap.enabled = true
document.body.appendChild(renderer.domElement)

// Handle window resize
window.addEventListener('resize', () => {
	renderer.setSize(window.innerWidth, window.innerHeight)
})

// Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 0.5)
scene.add(ambientLight)

const directionalLight = new THREE.DirectionalLight(0xffffff, 1)
directionalLight.position.set(10, 20, 10)
directionalLight.castShadow = true
directionalLight.shadow.mapSize.width = 2048
directionalLight.shadow.mapSize.height = 2048
scene.add(directionalLight)

// Start ambient sound
grasslandAmbience.play()

// Create ground
export const ground = createGround(world, RAPIER, scene)

// Build the parkour playground
buildParkour(world, RAPIER, scene)

// Create player
const {body: playerBody} = createPlayer(world, RAPIER, scene)

// Initialize input system
initInput(renderer, () => editMode)

// Initialize HUD
initHUD()

// Initialize editor
initEditor({
	config,
	scene,
	camera,
	renderer,
	ground,
	world,
	RAPIER,
	playerBody,
	setEditMode
})

// Network setup
setNetworkCallbacks({
	onConnected: (sessionId) => {
		console.log('Connected as', sessionId)
	},
	onPlayerJoined: (id, player) => {
		createRemotePlayerMesh(scene, id, player)
	},
	onPlayerLeft: (id) => {
		removeRemotePlayerMesh(scene, id)
	}
})

// Auto-connect to server
connect().catch((err) => console.error('Failed to connect:', err))

// Game loop
let lastTime = performance.now()
let shootCooldown = 0

function animate() {
	requestAnimationFrame(animate)

	const now = performance.now()
	const delta = (now - lastTime) / 1000
	lastTime = now

	// Update player (includes fixed-timestep physics world stepping)
	const {position, velocity, physicsSteps} = updatePlayer(delta, editMode, eventQueue)

	// Server reconciliation - smooth correction when server disagrees with client
	if (isConnected() && !editMode) {
		const serverState = getServerState()
		if (serverState) {
			const clientPos = playerBody.translation()
			const clientVel = playerBody.linvel()

			const dx = serverState.position.x - clientPos.x
			const dy = serverState.position.y - clientPos.y
			const dz = serverState.position.z - clientPos.z

			// Use horizontal drift for threshold (Y-axis handled separately)
			const horizontalDrift = Math.sqrt(dx * dx + dz * dz)
			const totalDrift = Math.sqrt(dx * dx + dy * dy + dz * dz)

			if (totalDrift > config.network.snapThreshold) {
				// Snap if way too far off (teleport/respawn)
				playerBody.setTranslation(serverState.position, true)
				playerBody.setLinvel(serverState.velocity, true)
			} else if (horizontalDrift > config.network.reconciliationThreshold) {
				// Blend horizontal position towards server
				playerBody.setTranslation(
					{
						x: clientPos.x + dx * 0.1,
						y: clientPos.y, // Don't fight Y during ground transitions
						z: clientPos.z + dz * 0.1
					},
					true
				)
				// Also blend horizontal velocity to prevent divergence
				playerBody.setLinvel(
					{
						x: clientVel.x + (serverState.velocity.x - clientVel.x) * 0.1,
						y: clientVel.y, // Keep client's Y velocity (gravity)
						z: clientVel.z + (serverState.velocity.z - clientVel.z) * 0.1
					},
					true
				)
			}

			// Only reconcile Y when both agree on grounded state AND Y drift is significant
			const yDrift = Math.abs(dy)
			const clientGrounded = clientVel.y > -0.1 && clientVel.y < 0.1 && clientPos.y < 1.0
			const groundedMatch = clientGrounded === serverState.isGrounded
			if (groundedMatch && yDrift > 0.3) {
				// Both agree on state, blend Y gently
				const newY = clientPos.y + dy * 0.05
				playerBody.setTranslation(
					{x: playerBody.translation().x, y: newY, z: playerBody.translation().z},
					true
				)
			}
		}
	}

	// Send input to server
	if (isConnected() && !editMode) {
		sendInput(
			{
				w: keys.w || keys.ArrowUp,
				a: keys.a || keys.ArrowLeft,
				s: keys.s || keys.ArrowDown,
				d: keys.d || keys.ArrowRight,
				jump: keys[' ']
			},
			yaw,
			pitch
		)
	}

	// Handle shooting
	shootCooldown -= delta
	if (
		!editMode &&
		(consumeShootPress() || (isShootHeld() && shootCooldown <= 0))
	) {
		if (shootCooldown <= 0) {
			const playerPos = playerBody.translation()
			const aimDir = getAimDirection()

			// Spawn slightly in front of player
			const spawnOffset = 1.0
			const origin = {
				x: playerPos.x + aimDir.x * spawnOffset,
				y: playerPos.y + aimDir.y * spawnOffset + 0.5,
				z: playerPos.z + aimDir.z * spawnOffset
			}

			spawnProjectile(world, RAPIER, scene, origin, aimDir, (hitCollider) => {
				console.log('Projectile hit:', hitCollider)
			})

			shootSounds.play()
			shootCooldown = config.projectile.cooldown
		}
	}

	// Handle collision events (drained after physics steps inside updatePlayer)
	eventQueue.drainCollisionEvents((handle1, handle2, started) => {
		handleCollisionEvent(handle1, handle2, started, world, scene)
	})

	// Check jumppad collisions (sensor intersections)
	world.intersectionPairsWith(playerBody.collider(0), (collider) => {
		const force = jumpPadForces.get(collider.handle)
		if (force !== undefined) {
			const vel = playerBody.linvel()
			playerBody.setLinvel({x: vel.x, y: force, z: vel.z}, true)
			jumpSounds.play()
		}
	})

	// Update projectiles (sync meshes, check lifetimes)
	updateProjectiles(delta, world, scene)

	// Update camera
	updateCamera(position, yaw, pitch)

	// Update HUD
	updateHUD(velocity)

	// Update remote players
	updateAllRemotePlayers(remotePlayers, delta)

	renderer.render(scene, camera)
}

animate()
