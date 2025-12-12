import * as Colyseus from 'colyseus.js'
import { getStateCallbacks } from 'colyseus.js'
import * as THREE from 'three'

// Input packet sent to server
interface InputPacket {
	w: boolean
	a: boolean
	s: boolean
	d: boolean
	jump: boolean
	yaw: number
	pitch: number
	seq: number
}

// Remote player data for rendering
export interface RemotePlayer {
	id: string
	position: THREE.Vector3
	velocity: THREE.Vector3
	yaw: number
	pitch: number
	isGrounded: boolean
	name: string
	playerIndex: number
	// For interpolation
	targetPosition: THREE.Vector3
	lastUpdateTime: number
}

// Network state
let client: Colyseus.Client | null = null
// biome-ignore lint/suspicious/noExplicitAny: Colyseus schema typing is complex
let room: Colyseus.Room<any> | null = null
let localSessionId: string | null = null
let inputSeq = 0

// Remote players (excludes local player)
export const remotePlayers = new Map<string, RemotePlayer>()

// Callbacks
let onConnectedCallback: ((sessionId: string) => void) | null = null
let onDisconnectedCallback: (() => void) | null = null
let onPlayerJoinedCallback:
	| ((id: string, player: RemotePlayer) => void)
	| null = null
let onPlayerLeftCallback: ((id: string) => void) | null = null

export function setNetworkCallbacks(callbacks: {
	onConnected?: (sessionId: string) => void
	onDisconnected?: () => void
	onPlayerJoined?: (id: string, player: RemotePlayer) => void
	onPlayerLeft?: (id: string) => void
}) {
	onConnectedCallback = callbacks.onConnected || null
	onDisconnectedCallback = callbacks.onDisconnected || null
	onPlayerJoinedCallback = callbacks.onPlayerJoined || null
	onPlayerLeftCallback = callbacks.onPlayerLeft || null
}

export async function connect(
	serverUrl: string = 'ws://localhost:2567'
): Promise<string> {
	client = new Colyseus.Client(serverUrl)

	try {
		room = await client.joinOrCreate('my_room', {
			name: `Player_${Math.floor(Math.random() * 1000)}`
		})

		localSessionId = room.sessionId
		console.log('Connected to room:', room.roomId, 'as', localSessionId)

		// Set up state callbacks using the 0.16 API
		const $ = getStateCallbacks(room)

		// Listen for new players
		$(room.state).players.onAdd((player: {
			position: {x: number; y: number; z: number}
			velocity: {x: number; y: number; z: number}
			yaw: number
			pitch: number
			isGrounded: boolean
			name: string
			playerIndex: number
		}, sessionId: string) => {
			if (sessionId === localSessionId) {
				console.log('Local player added:', sessionId)
				return
			}

			console.log('Remote player joined:', sessionId)
			addRemotePlayer(sessionId, player)

			// Listen for position changes
			$(player.position).onChange(() => {
				const rp = remotePlayers.get(sessionId)
				if (rp) {
					rp.targetPosition.set(
						player.position.x,
						player.position.y,
						player.position.z
					)
					rp.velocity.set(
						player.velocity.x,
						player.velocity.y,
						player.velocity.z
					)
					rp.lastUpdateTime = performance.now()
				}
			})

			// Listen for other property changes
			$(player).onChange(() => {
				const rp = remotePlayers.get(sessionId)
				if (rp) {
					rp.yaw = player.yaw
					rp.pitch = player.pitch
					rp.isGrounded = player.isGrounded
				}
			})
		})

		// Listen for players leaving
		$(room.state).players.onRemove((_player: unknown, sessionId: string) => {
			console.log('Player left:', sessionId)
			remotePlayers.delete(sessionId)
			onPlayerLeftCallback?.(sessionId)
		})

		room.onLeave((code: number) => {
			console.log('Left room with code:', code)
			remotePlayers.clear()
			onDisconnectedCallback?.()
		})

		onConnectedCallback?.(localSessionId)
		return localSessionId
	} catch (e) {
		console.error('Failed to connect:', e)
		throw e
	}
}

function addRemotePlayer(
	sessionId: string,
	player: {
		position: {x: number; y: number; z: number}
		velocity: {x: number; y: number; z: number}
		yaw: number
		pitch: number
		isGrounded: boolean
		name: string
		playerIndex: number
	}
) {
	const remotePlayer: RemotePlayer = {
		id: sessionId,
		position: new THREE.Vector3(
			player.position.x,
			player.position.y,
			player.position.z
		),
		velocity: new THREE.Vector3(
			player.velocity.x,
			player.velocity.y,
			player.velocity.z
		),
		targetPosition: new THREE.Vector3(
			player.position.x,
			player.position.y,
			player.position.z
		),
		yaw: player.yaw,
		pitch: player.pitch,
		isGrounded: player.isGrounded,
		name: player.name,
		playerIndex: player.playerIndex,
		lastUpdateTime: performance.now()
	}
	remotePlayers.set(sessionId, remotePlayer)
	onPlayerJoinedCallback?.(sessionId, remotePlayer)
}

export function disconnect() {
	room?.leave()
	room = null
	client = null
	localSessionId = null
	remotePlayers.clear()
}

export function sendInput(
	keys: {w: boolean; a: boolean; s: boolean; d: boolean; jump: boolean},
	yaw: number,
	pitch: number
) {
	if (!room) return

	const packet: InputPacket = {
		...keys,
		yaw,
		pitch,
		seq: inputSeq++
	}

	room.send('input', packet)
}

export function isConnected(): boolean {
	return room !== null
}

export function getLocalSessionId(): string | null {
	return localSessionId
}

// Get server state for local player (for server reconciliation)
export function getServerState(): {
	position: {x: number; y: number; z: number}
	velocity: {x: number; y: number; z: number}
	isGrounded: boolean
} | null {
	if (!room || !localSessionId) return null
	const player = room.state?.players?.get(localSessionId)
	if (!player) return null
	return {
		position: {x: player.position.x, y: player.position.y, z: player.position.z},
		velocity: {x: player.velocity.x, y: player.velocity.y, z: player.velocity.z},
		isGrounded: player.isGrounded
	}
}

// Legacy function for compatibility
export function getServerPosition(): {x: number; y: number; z: number} | null {
	const state = getServerState()
	return state?.position ?? null
}

// Get local player's index
export function getLocalPlayerIndex(): number | null {
	if (!room || !localSessionId) return null
	const player = room.state?.players?.get(localSessionId)
	if (!player) return null
	return player.playerIndex
}
