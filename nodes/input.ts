import {config} from '../config'

// Key state
export const keys: Record<string, boolean> = {
	w: false,
	a: false,
	s: false,
	d: false,
	ArrowUp: false,
	ArrowLeft: false,
	ArrowDown: false,
	ArrowRight: false,
	' ': false
}

// Mouse look state
export let yaw = 0
export let pitch = -0.3 // Start slightly looking down

export function setYaw(value: number) {
	yaw = value
}

export function setPitch(value: number) {
	pitch = value
}

// Pointer lock state
let renderer: THREE.WebGLRenderer | null = null
let instructions: HTMLElement | null = null
let crosshair: HTMLElement | null = null
let editModeGetter: () => boolean = () => false

export function initInput(
	rendererRef: THREE.WebGLRenderer,
	getEditMode: () => boolean
) {
	renderer = rendererRef
	editModeGetter = getEditMode
	instructions = document.getElementById('instructions')
	crosshair = document.getElementById('crosshair')

	// Key listeners
	window.addEventListener('keydown', (e) => {
		if (e.key in keys) {
			keys[e.key] = true
			e.preventDefault()
		}
	})

	window.addEventListener('keyup', (e) => {
		if (e.key in keys) {
			keys[e.key] = false
		}
	})

	// Pointer lock
	renderer.domElement.addEventListener('click', () => {
		renderer?.domElement.requestPointerLock()
	})

	document.addEventListener('pointerlockchange', () => {
		if (document.pointerLockElement === renderer?.domElement) {
			if (instructions) instructions.style.display = 'none'
			if (crosshair) crosshair.style.display = 'block'
		} else {
			if (instructions) instructions.style.display = 'block'
			if (crosshair) crosshair.style.display = 'none'
		}
	})

	// Mouse look
	document.addEventListener('mousemove', (e) => {
		if (
			document.pointerLockElement === renderer?.domElement &&
			!editModeGetter()
		) {
			yaw -= e.movementX * config.camera.sensitivity
			pitch -= e.movementY * config.camera.sensitivity
			// Clamp pitch for third-person (allow looking down more, limit looking up)
			pitch = Math.max(-Math.PI / 3, Math.min(Math.PI / 4, pitch))
		}
	})
}

// Get wish direction based on input and yaw
export function getWishDirection(editMode: boolean): {
	wishX: number
	wishZ: number
	wishLen: number
} {
	let inputX = 0
	let inputZ = 0

	if (!editMode) {
		if (keys.w || keys.ArrowUp) inputZ = 1
		if (keys.s || keys.ArrowDown) inputZ = -1
		if (keys.a || keys.ArrowLeft) inputX = -1
		if (keys.d || keys.ArrowRight) inputX = 1
	}

	// Normalize input
	const inputLen = Math.sqrt(inputX * inputX + inputZ * inputZ)
	if (inputLen > 0) {
		inputX /= inputLen
		inputZ /= inputLen
	}

	// Rotate wish direction by camera yaw
	const sinYaw = Math.sin(yaw)
	const cosYaw = Math.cos(yaw)
	const wishX = sinYaw * inputZ - cosYaw * inputX
	const wishZ = cosYaw * inputZ + sinYaw * inputX

	return {wishX, wishZ, wishLen: inputLen}
}

// Check if jump key is pressed
export function isJumpPressed(): boolean {
	return keys[' ']
}
