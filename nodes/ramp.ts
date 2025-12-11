import type RAPIER from '@dimforge/rapier3d-compat'
import * as THREE from 'three'
import {type EditorObject, editorObjects, generateId} from '../types'

export function createRamp(
	world: RAPIER.World,
	RAPIER: typeof import('@dimforge/rapier3d-compat'),
	scene: THREE.Scene,
	x: number,
	y: number,
	z: number,
	w: number,
	h: number,
	d: number,
	rotX: number,
	rotZ: number,
	color = 0x888888
): EditorObject {
	const geometry = new THREE.BoxGeometry(w, h, d)
	const material = new THREE.MeshStandardMaterial({color})
	const mesh = new THREE.Mesh(geometry, material)
	mesh.position.set(x, y, z)
	mesh.rotation.x = rotX
	mesh.rotation.z = rotZ
	mesh.castShadow = true
	mesh.receiveShadow = true
	scene.add(mesh)

	// Create trimesh collider with rotated vertices
	const positions = geometry.attributes.position.array as Float32Array
	const indices = geometry.index?.array as Uint16Array
	const rotatedPositions = new Float32Array(positions.length)
	const euler = new THREE.Euler(rotX, 0, rotZ)
	const quat = new THREE.Quaternion().setFromEuler(euler)
	for (let i = 0; i < positions.length; i += 3) {
		const v = new THREE.Vector3(
			positions[i],
			positions[i + 1],
			positions[i + 2]
		)
		v.applyQuaternion(quat)
		rotatedPositions[i] = v.x
		rotatedPositions[i + 1] = v.y
		rotatedPositions[i + 2] = v.z
	}
	const bodyDesc = RAPIER.RigidBodyDesc.fixed().setTranslation(x, y, z)
	const body = world.createRigidBody(bodyDesc)
	const colliderDesc = RAPIER.ColliderDesc.trimesh(
		rotatedPositions,
		new Uint32Array(indices)
	)
	world.createCollider(colliderDesc, body)

	const obj: EditorObject = {
		id: generateId('ramp'),
		type: 'ramp',
		mesh,
		body,
		props: {w, h, d, rotX, rotZ, color}
	}
	editorObjects.push(obj)
	return obj
}
