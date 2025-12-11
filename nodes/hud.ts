import {config} from '../config'

let speedText: HTMLElement | null = null
let speedFill: HTMLElement | null = null

export function initHUD() {
	speedText = document.getElementById('speed-text')
	speedFill = document.getElementById('speed-fill')
}

export function updateHUD(velocity: {x: number; y: number; z: number}) {
	if (!speedText || !speedFill) return

	const horizontalSpeed = Math.sqrt(
		velocity.x * velocity.x + velocity.z * velocity.z
	)
	speedText.textContent = horizontalSpeed.toFixed(1)

	const speedPercent = Math.min(
		(horizontalSpeed / config.movement.bhopMaxSpeed) * 100,
		100
	)
	speedFill.style.width = `${speedPercent}%`

	// Color: green at normal speed, yellow/orange as you go faster
	if (horizontalSpeed > config.movement.maxSpeed * 1.5) {
		speedFill.style.background = '#f84'
	} else if (horizontalSpeed > config.movement.maxSpeed) {
		speedFill.style.background = '#ff4'
	} else {
		speedFill.style.background = '#4f8'
	}
}
