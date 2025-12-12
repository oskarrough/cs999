import * as THREE from 'three'
import {config} from '../config'
import type {RemotePlayer} from './network'

// Remote player meshes
const playerMeshes = new Map<string, THREE.Group>()

// Create a text sprite for player labels
function createTextSprite(text: string): THREE.Sprite {
	const canvas = document.createElement('canvas')
	const ctx = canvas.getContext('2d')!
	canvas.width = 128
	canvas.height = 64

	// Draw background
	ctx.fillStyle = 'rgba(0, 0, 0, 0.6)'
	ctx.roundRect(4, 4, 120, 56, 8)
	ctx.fill()

	// Draw text
	ctx.font = 'bold 36px sans-serif'
	ctx.textAlign = 'center'
	ctx.textBaseline = 'middle'
	ctx.fillStyle = '#ffffff'
	ctx.fillText(text, 64, 32)

	const texture = new THREE.CanvasTexture(canvas)
	const material = new THREE.SpriteMaterial({map: texture})
	const sprite = new THREE.Sprite(material)
	sprite.scale.set(1.5, 0.75, 1)
	return sprite
}

export function createRemotePlayerMesh(
	scene: THREE.Scene,
	id: string,
	player: RemotePlayer
): THREE.Group {
	const group = new THREE.Group()

	// Body (blue color to distinguish from local player)
	const bodyGeometry = new THREE.BoxGeometry(0.8, 1, 0.8)
	const bodyMaterial = new THREE.MeshStandardMaterial({
		color: 0x3498db
	})
	const bodyMesh = new THREE.Mesh(bodyGeometry, bodyMaterial)
	bodyMesh.castShadow = true
	group.add(bodyMesh)

	// Add player number label above head
	const label = createTextSprite(`#${player.playerIndex}`)
	label.position.set(0, 1.2, 0)
	group.add(label)

	group.position.copy(player.position)
	group.rotation.y = player.yaw

	scene.add(group)
	playerMeshes.set(id, group)

	return group
}

export function removeRemotePlayerMesh(scene: THREE.Scene, id: string) {
	const mesh = playerMeshes.get(id)
	if (mesh) {
		scene.remove(mesh)
		playerMeshes.delete(id)
	}
}

export function updateRemotePlayerMesh(
	id: string,
	player: RemotePlayer,
	delta: number
) {
	const mesh = playerMeshes.get(id)
	if (!mesh) return

	// Extrapolate target position using velocity
	const timeSinceUpdate = (performance.now() - player.lastUpdateTime) / 1000
	const extrapolated = player.targetPosition.clone().addScaledVector(
		player.velocity,
		Math.min(timeSinceUpdate, 0.1) // Cap extrapolation to 100ms to avoid overshooting
	)

	// Interpolate position towards extrapolated target
	mesh.position.lerp(
		extrapolated,
		Math.min(config.network.interpolationSpeed * delta, 1)
	)

	// Update actual player position for next frame
	player.position.copy(mesh.position)

	// Snap rotation
	mesh.rotation.y = player.yaw
}

export function updateAllRemotePlayers(
	remotePlayers: Map<string, RemotePlayer>,
	delta: number
) {
	remotePlayers.forEach((player, id) => {
		updateRemotePlayerMesh(id, player, delta)
	})
}

export function getRemotePlayerMeshes(): Map<string, THREE.Group> {
	return playerMeshes
}
