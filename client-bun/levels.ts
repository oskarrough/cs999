import type RAPIER from '@dimforge/rapier3d-compat'
import * as THREE from 'three'
import {config} from './config'
import {createJumpPad} from './nodes/jumppad'
import {createPlatform} from './nodes/platform'
import {createRamp} from './nodes/ramp'
import {createSpawnPoint} from './nodes/spawn'
import {editorObjects, type LevelData} from './types'

// Remove an object from the scene and physics world
export function removeObject(
	id: string,
	world: RAPIER.World,
	scene: THREE.Scene
) {
	const index = editorObjects.findIndex((o) => o.id === id)
	if (index === -1) return

	const obj = editorObjects[index]

	// Remove mesh from scene
	scene.remove(obj.mesh)
	obj.mesh.geometry.dispose()
	;(obj.mesh.material as THREE.Material).dispose()

	// Remove physics body
	if (obj.body) {
		world.removeRigidBody(obj.body)
	}

	// Remove from array
	editorObjects.splice(index, 1)
}

// Serialize current level to JSON format
export function serializeLevel(name: string): LevelData {
	const objects = editorObjects.map((obj) => {
		const base: LevelData['objects'][number] = {
			id: obj.id,
			type: obj.type,
			position: [obj.mesh.position.x, obj.mesh.position.y, obj.mesh.position.z]
		}

		if (obj.type === 'platform' || obj.type === 'ramp') {
			base.scale = [
				obj.props.w as number,
				obj.props.h as number,
				obj.props.d as number
			]
			base.color = `#${(obj.props.color as number).toString(16).padStart(6, '0')}`
		}
		if (obj.type === 'ramp') {
			base.rotation = [obj.props.rotX as number, 0, obj.props.rotZ as number]
		}
		if (obj.type === 'jumppad') {
			base.force = obj.props.force as number
		}

		return base
	})

	// Find spawn point or use default
	const spawnObj = editorObjects.find((o) => o.type === 'spawnpoint')
	const spawnPoint: [number, number, number] = spawnObj
		? [
				spawnObj.mesh.position.x,
				spawnObj.mesh.position.y - 0.75,
				spawnObj.mesh.position.z
			]
		: [0, 1, 0]

	return {
		name,
		globals: {
			gravity: -9.81,
			jumpVelocity: config.movement.jumpVelocity,
			groundAccel: config.movement.groundAccel,
			airAccel: config.movement.airAccel,
			maxSpeed: config.movement.maxSpeed,
			skyColor: `#${config.visuals.skyColor.toString(16).padStart(6, '0')}`
		},
		objects,
		spawnPoint
	}
}

// Clear all objects from the level
export function clearLevel(world: RAPIER.World, scene: THREE.Scene) {
	while (editorObjects.length > 0) {
		removeObject(editorObjects[0].id, world, scene)
	}
}

// Load level from data
export function loadLevelData(
	data: LevelData,
	world: RAPIER.World,
	RAPIER: typeof import('@dimforge/rapier3d-compat'),
	scene: THREE.Scene
) {
	// Clear current level
	clearLevel(world, scene)

	// Apply globals
	if (data.globals) {
		config.movement.jumpVelocity = data.globals.jumpVelocity
		config.movement.groundAccel = data.globals.groundAccel
		config.movement.airAccel = data.globals.airAccel
		config.movement.maxSpeed = data.globals.maxSpeed
		if (data.globals.skyColor) {
			const skyHex = parseInt(data.globals.skyColor.replace('#', ''), 16)
			config.visuals.skyColor = skyHex
			scene.background = new THREE.Color(skyHex)
		}
	}

	// Create objects
	for (const obj of data.objects) {
		const [x, y, z] = obj.position
		switch (obj.type) {
			case 'platform': {
				const [w, h, d] = obj.scale || [4, 0.5, 4]
				const color = obj.color
					? parseInt(obj.color.replace('#', ''), 16)
					: 0x666666
				createPlatform(world, RAPIER, scene, x, y, z, w, h, d, color)
				break
			}
			case 'ramp': {
				const [w, h, d] = obj.scale || [4, 0.3, 6]
				const [rotX, , rotZ] = obj.rotation || [0, 0, 0]
				const color = obj.color
					? parseInt(obj.color.replace('#', ''), 16)
					: 0x888888
				createRamp(world, RAPIER, scene, x, y, z, w, h, d, rotX, rotZ, color)
				break
			}
			case 'jumppad': {
				createJumpPad(world, RAPIER, scene, x, y, z, obj.force || 15)
				break
			}
			case 'spawnpoint': {
				createSpawnPoint(scene, x, y, z)
				break
			}
		}
	}
}

// Build the default parkour playground
export function buildParkour(
	world: RAPIER.World,
	RAPIER: typeof import('@dimforge/rapier3d-compat'),
	scene: THREE.Scene
) {
	// Starting area - low stepping stones
	createPlatform(world, RAPIER, scene, -5, 0.5, -5, 3, 0.3, 3, 0x5588cc)
	createPlatform(world, RAPIER, scene, -8, 1.2, -5, 2.5, 0.3, 2.5, 0x5588cc)
	createPlatform(world, RAPIER, scene, -11, 2, -5, 2, 0.3, 2, 0x5588cc)

	// Ramp leading up from ground
	createRamp(world, RAPIER, scene, 5, 1, 0, 4, 0.3, 6, -0.3, 0, 0xaa6633)

	// Mid-height platforms - strafe jumping practice
	createPlatform(world, RAPIER, scene, 8, 2.5, 0, 3, 0.3, 3, 0xcc8855)
	createPlatform(world, RAPIER, scene, 12, 3, 3, 2.5, 0.3, 2.5, 0xcc8855)
	createPlatform(world, RAPIER, scene, 15, 3.5, 0, 2, 0.3, 2, 0xcc8855)
	createPlatform(world, RAPIER, scene, 18, 4, -2, 2, 0.3, 2, 0xcc8855)

	// Tower climb - vertical challenge
	createPlatform(world, RAPIER, scene, -12, 3, 5, 2, 0.3, 2, 0x55aa55)
	createPlatform(world, RAPIER, scene, -10, 4.5, 7, 1.8, 0.3, 1.8, 0x55aa55)
	createPlatform(world, RAPIER, scene, -12, 6, 9, 1.5, 0.3, 1.5, 0x55aa55)
	createPlatform(world, RAPIER, scene, -10, 7.5, 11, 1.5, 0.3, 1.5, 0x55aa55)
	createPlatform(world, RAPIER, scene, -11, 9, 13, 3, 0.3, 3, 0xffcc00)

	// Pillars to jump on top of
	createPlatform(world, RAPIER, scene, 0, 1.5, 10, 1.5, 3, 1.5, 0x884466)
	createPlatform(world, RAPIER, scene, 3, 2, 12, 1.5, 4, 1.5, 0x884466)
	createPlatform(world, RAPIER, scene, -2, 2.5, 13, 1.5, 5, 1.5, 0x884466)
	createPlatform(world, RAPIER, scene, 1, 3, 15, 2, 0.3, 2, 0xffcc00)

	// Long jump challenge
	createPlatform(world, RAPIER, scene, 10, 1, -10, 4, 0.3, 4, 0x6666aa)
	createPlatform(world, RAPIER, scene, 17, 1.2, -10, 2, 0.3, 2, 0x6666aa)
	createPlatform(world, RAPIER, scene, 22, 1.4, -10, 2, 0.3, 2, 0x6666aa)
	createPlatform(world, RAPIER, scene, 28, 1.6, -10, 3, 0.3, 3, 0xffcc00)

	// Zigzag precision path
	createPlatform(world, RAPIER, scene, -5, 1, 8, 2, 0.3, 2, 0xaa5555)
	createPlatform(world, RAPIER, scene, -3, 1.5, 5, 1.8, 0.3, 1.8, 0xaa5555)
	createPlatform(world, RAPIER, scene, -6, 2, 3, 1.5, 0.3, 1.5, 0xaa5555)
	createPlatform(world, RAPIER, scene, -4, 2.5, 1, 1.5, 0.3, 1.5, 0xaa5555)

	// Speed ramp for bhop practice
	createRamp(world, RAPIER, scene, -8, 0.8, -12, 6, 0.3, 3, 0, 0.25, 0x33aa88)
	createPlatform(world, RAPIER, scene, -14, 1.5, -12, 3, 0.3, 3, 0x33aa88)

	// Floating island cluster (high skill)
	createPlatform(world, RAPIER, scene, 0, 5, -5, 2, 0.3, 2, 0xff6699)
	createPlatform(world, RAPIER, scene, -3, 5.5, -7, 1.5, 0.3, 1.5, 0xff6699)
	createPlatform(world, RAPIER, scene, 2, 6, -8, 1.5, 0.3, 1.5, 0xff6699)
	createPlatform(world, RAPIER, scene, -1, 7, -10, 1.2, 0.3, 1.2, 0xff6699)
	createPlatform(world, RAPIER, scene, 0, 8, -12, 2.5, 0.3, 2.5, 0xffcc00)

	// Add a jump pad for testing
	createJumpPad(world, RAPIER, scene, 0, 0.15, 5, 15)
}
