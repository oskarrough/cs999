import type RAPIER from '@dimforge/rapier3d-compat'
import * as THREE from 'three'
import {config} from '../config'

let groundMesh: THREE.Mesh

export function createGround(
	world: RAPIER.World,
	RAPIER: typeof import('@dimforge/rapier3d-compat'),
	scene: THREE.Scene
): THREE.Mesh {
	// Ground physics body
	const groundBodyDesc = RAPIER.RigidBodyDesc.fixed().setTranslation(
		0,
		-0.25,
		0
	)
	const groundBody = world.createRigidBody(groundBodyDesc)
	const groundColliderDesc = RAPIER.ColliderDesc.cuboid(80, 0.25, 80)
	world.createCollider(groundColliderDesc, groundBody)

	// Ground mesh
	const groundGeometry = new THREE.BoxGeometry(160, 0.5, 160)
	const groundMaterial = new THREE.MeshStandardMaterial({
		color: config.visuals.groundColor
	})
	groundMesh = new THREE.Mesh(groundGeometry, groundMaterial)
	groundMesh.position.y = -0.25
	groundMesh.receiveShadow = true
	scene.add(groundMesh)

	return groundMesh
}

export function getGround(): THREE.Mesh {
	return groundMesh
}
