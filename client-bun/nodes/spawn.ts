import * as THREE from 'three'
import {type EditorObject, editorObjects, generateId} from '../types'

export function createSpawnPoint(
	scene: THREE.Scene,
	x: number,
	y: number,
	z: number
): EditorObject {
	// Visual only - green cone pointing up
	const geometry = new THREE.ConeGeometry(0.5, 1.5, 8)
	const material = new THREE.MeshStandardMaterial({color: 0x00ff00})
	const mesh = new THREE.Mesh(geometry, material)
	mesh.position.set(x, y + 0.75, z) // Offset so base is at y
	mesh.castShadow = true
	scene.add(mesh)

	const obj: EditorObject = {
		id: generateId('spawnpoint'),
		type: 'spawnpoint',
		mesh,
		body: null,
		props: {}
	}
	editorObjects.push(obj)
	return obj
}
