import type RAPIER from '@dimforge/rapier3d-compat'
import * as THREE from 'three'
import {type EditorObject, editorObjects, generateId} from '../types'

export function createPlatform(
	world: RAPIER.World,
	RAPIER: typeof import('@dimforge/rapier3d-compat'),
	scene: THREE.Scene,
	x: number,
	y: number,
	z: number,
	w = 4,
	h = 0.5,
	d = 4,
	color = 0x666666
): EditorObject {
	const bodyDesc = RAPIER.RigidBodyDesc.fixed().setTranslation(x, y, z)
	const body = world.createRigidBody(bodyDesc)
	const colliderDesc = RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2)
	world.createCollider(colliderDesc, body)

	const geometry = new THREE.BoxGeometry(w, h, d)
	const material = new THREE.MeshStandardMaterial({color})
	const mesh = new THREE.Mesh(geometry, material)
	mesh.position.set(x, y, z)
	mesh.castShadow = true
	mesh.receiveShadow = true
	scene.add(mesh)

	const obj: EditorObject = {
		id: generateId('platform'),
		type: 'platform',
		mesh,
		body,
		props: {w, h, d, color}
	}
	editorObjects.push(obj)
	return obj
}
