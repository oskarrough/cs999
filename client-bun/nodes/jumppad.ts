import type RAPIER from '@dimforge/rapier3d-compat'
import * as THREE from 'three'
import {type EditorObject, editorObjects, generateId} from '../types'

// Map collider handles to jump pad force values
export const jumpPadForces = new Map<number, number>()

export function createJumpPad(
	world: RAPIER.World,
	RAPIER: typeof import('@dimforge/rapier3d-compat'),
	scene: THREE.Scene,
	x: number,
	y: number,
	z: number,
	force = 15
): EditorObject {
	// Create sensor collider (no solid collision, just detection)
	const bodyDesc = RAPIER.RigidBodyDesc.fixed().setTranslation(x, y, z)
	const body = world.createRigidBody(bodyDesc)
	const colliderDesc = RAPIER.ColliderDesc.cylinder(0.15, 1).setSensor(true)
	const collider = world.createCollider(colliderDesc, body)
	// Store force for collision handling
	jumpPadForces.set(collider.handle, force)

	// Visual mesh - orange cylinder
	const geometry = new THREE.CylinderGeometry(1, 1, 0.3, 16)
	const material = new THREE.MeshStandardMaterial({color: 0xff6600})
	const mesh = new THREE.Mesh(geometry, material)
	mesh.position.set(x, y, z)
	mesh.castShadow = true
	mesh.receiveShadow = true
	scene.add(mesh)

	const obj: EditorObject = {
		id: generateId('jumppad'),
		type: 'jumppad',
		mesh,
		body,
		props: {force}
	}
	editorObjects.push(obj)
	return obj
}
