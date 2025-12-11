import * as THREE from 'three'
import {config} from '../config'

let camera: THREE.PerspectiveCamera

export function createCamera(): THREE.PerspectiveCamera {
	camera = new THREE.PerspectiveCamera(
		75,
		window.innerWidth / window.innerHeight,
		0.1,
		1000
	)
	camera.position.set(0, 2, 0)

	// Handle window resize
	window.addEventListener('resize', () => {
		camera.aspect = window.innerWidth / window.innerHeight
		camera.updateProjectionMatrix()
	})

	return camera
}

export function updateCamera(
	playerPosition: THREE.Vector3,
	yaw: number,
	pitch: number
) {
	// Third-person camera: orbit around player based on yaw/pitch
	const camX =
		playerPosition.x - Math.sin(yaw) * Math.cos(pitch) * config.camera.distance
	const camY =
		playerPosition.y +
		config.camera.height -
		Math.sin(pitch) * config.camera.distance
	const camZ =
		playerPosition.z - Math.cos(yaw) * Math.cos(pitch) * config.camera.distance

	camera.position.set(camX, camY, camZ)
	camera.lookAt(playerPosition.x, playerPosition.y + 0.5, playerPosition.z)
}

export function getCamera(): THREE.PerspectiveCamera {
	return camera
}
