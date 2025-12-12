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
	const cosPitch = Math.cos(pitch)
	const sinPitch = Math.sin(pitch)
	const sinYaw = Math.sin(yaw)
	const cosYaw = Math.cos(yaw)

	// Camera position behind player
	const camX = playerPosition.x - sinYaw * cosPitch * config.camera.distance
	const camY =
		playerPosition.y + config.camera.height - sinPitch * config.camera.distance
	const camZ = playerPosition.z - cosYaw * cosPitch * config.camera.distance

	camera.position.set(camX, camY, camZ)

	// Look above and past player - puts player in lower screen, crosshair shows world ahead
	camera.lookAt(
		playerPosition.x + sinYaw * config.camera.lookPastDist,
		playerPosition.y + config.camera.lookAbove,
		playerPosition.z + cosYaw * config.camera.lookPastDist
	)
}

export function getCamera(): THREE.PerspectiveCamera {
	return camera
}
