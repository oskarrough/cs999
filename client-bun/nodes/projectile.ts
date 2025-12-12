import type RAPIER from '@dimforge/rapier3d-compat'
import * as THREE from 'three'
import {CollisionMasks, config} from '../config'

export interface Projectile {
	body: RAPIER.RigidBody
	collider: RAPIER.Collider
	mesh: THREE.Mesh
	lifetime: number
	bounce: boolean
	onHit?: (hitCollider: RAPIER.Collider) => void
}

// Active projectiles
const projectiles: Projectile[] = []

// Set of projectile collider handles for identification
const projectileHandles = new Set<number>()

// Shared geometry/material for performance
let sharedGeometry: THREE.SphereGeometry | null = null
let sharedMaterial: THREE.MeshStandardMaterial | null = null

function getSharedAssets() {
	if (!sharedGeometry) {
		sharedGeometry = new THREE.SphereGeometry(config.projectile.radius, 8, 6)
	}
	if (!sharedMaterial) {
		sharedMaterial = new THREE.MeshStandardMaterial({
			color: 0x00ffff,
			emissive: 0x004444
		})
	}
	return {geometry: sharedGeometry, material: sharedMaterial}
}

export function spawnProjectile(
	world: RAPIER.World,
	RAPIER: typeof import('@dimforge/rapier3d-compat'),
	scene: THREE.Scene,
	origin: {x: number; y: number; z: number},
	direction: {x: number; y: number; z: number},
	onHit?: (hitCollider: RAPIER.Collider) => void,
	bounce: boolean = config.projectile.bounce
): Projectile {
	const speed = config.projectile.speed

	// Create dynamic rigid body with CCD for fast objects
	const bodyDesc = RAPIER.RigidBodyDesc.dynamic()
		.setTranslation(origin.x, origin.y, origin.z)
		.setLinvel(direction.x * speed, direction.y * speed, direction.z * speed)
		.setCcdEnabled(true)
		.setGravityScale(0.3) // Slight gravity for arced shots

	const body = world.createRigidBody(bodyDesc)

	// Create collider with collision events enabled
	const colliderDesc = RAPIER.ColliderDesc.ball(config.projectile.radius)
		.setCollisionGroups(CollisionMasks.playerProjectile)
		.setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS)
		.setRestitution(0.3)

	const collider = world.createCollider(colliderDesc, body)

	// Tag collider for identification in collision events
	projectileHandles.add(collider.handle)

	// Create visual mesh
	const {geometry, material} = getSharedAssets()
	const mesh = new THREE.Mesh(geometry, material)
	mesh.position.set(origin.x, origin.y, origin.z)
	mesh.castShadow = true
	scene.add(mesh)

	const projectile: Projectile = {
		body,
		collider,
		mesh,
		lifetime: config.projectile.lifetime,
		bounce,
		onHit
	}

	projectiles.push(projectile)
	return projectile
}

export function destroyProjectile(
	projectile: Projectile,
	world: RAPIER.World,
	scene: THREE.Scene
) {
	const index = projectiles.indexOf(projectile)
	if (index === -1) return

	// Clean up handle tracking
	projectileHandles.delete(projectile.collider.handle)

	// Remove from physics world
	world.removeRigidBody(projectile.body)

	// Remove mesh from scene (don't dispose shared geometry/material)
	scene.remove(projectile.mesh)

	// Remove from active list
	projectiles.splice(index, 1)
}

export function updateProjectiles(
	delta: number,
	world: RAPIER.World,
	scene: THREE.Scene
) {
	// Update all projectiles (iterate backwards for safe removal)
	for (let i = projectiles.length - 1; i >= 0; i--) {
		const p = projectiles[i]
		if (!p) continue

		p.lifetime -= delta

		// Sync mesh to physics body
		const pos = p.body.translation()
		p.mesh.position.set(pos.x, pos.y, pos.z)

		// Destroy if lifetime expired
		if (p.lifetime <= 0) {
			destroyProjectile(p, world, scene)
		}
	}
}

export function handleCollisionEvent(
	handle1: number,
	handle2: number,
	started: boolean,
	world: RAPIER.World,
	scene: THREE.Scene
) {
	if (!started) return // Only handle collision start

	const collider1 = world.getCollider(handle1)
	const collider2 = world.getCollider(handle2)

	// Find if either collider is a projectile
	let projectileCollider: RAPIER.Collider | null = null
	let hitCollider: RAPIER.Collider | null = null

	if (collider1 && projectileHandles.has(collider1.handle)) {
		projectileCollider = collider1
		hitCollider = collider2
	} else if (collider2 && projectileHandles.has(collider2.handle)) {
		projectileCollider = collider2
		hitCollider = collider1
	}

	if (!projectileCollider || !hitCollider) return

	// Find the projectile object
	const projectile = projectiles.find((p) => p.collider === projectileCollider)
	if (!projectile) return

	// Call hit callback
	if (projectile.onHit) {
		projectile.onHit(hitCollider)
	}

	// Destroy projectile on impact (unless it bounces)
	if (!projectile.bounce) {
		destroyProjectile(projectile, world, scene)
	}
}

export function getActiveProjectiles(): readonly Projectile[] {
	return projectiles
}
