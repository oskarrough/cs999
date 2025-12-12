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
	pitch,
	yaw
} from '../nodes/input'
import {jumpPadForces} from '../nodes/jumppad'
import {createPlayer, updatePlayer} from '../nodes/player'
import {
	handleCollisionEvent,
	spawnProjectile,
	updateProjectiles
} from '../nodes/projectile'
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

// Game loop
let lastTime = performance.now()
let shootCooldown = 0

function animate() {
	requestAnimationFrame(animate)

	const now = performance.now()
	const delta = (now - lastTime) / 1000
	lastTime = now

	// Update player
	const {position, velocity} = updatePlayer(delta, editMode)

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

	// Check jumppad collisions (sensor intersections)
	world.intersectionPairsWith(playerBody.collider(0), (collider) => {
		const force = jumpPadForces.get(collider.handle)
		if (force !== undefined) {
			const vel = playerBody.linvel()
			playerBody.setLinvel({x: vel.x, y: force, z: vel.z}, true)
			jumpSounds.play()
		}
	})

	// Physics step with event queue
	world.step(eventQueue)

	// Handle collision events
	eventQueue.drainCollisionEvents((handle1, handle2, started) => {
		handleCollisionEvent(handle1, handle2, started, world, scene)
	})

	// Update projectiles (sync meshes, check lifetimes)
	updateProjectiles(delta, world, scene)

	// Update camera
	updateCamera(position, yaw, pitch)

	// Update HUD
	updateHUD(velocity)

	renderer.render(scene, camera)
}

animate()
