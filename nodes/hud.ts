import {config} from '../config'
import {getMuted, toggleMute, uiClick} from '../sounds'

let speedText: HTMLElement | null = null
let speedFill: HTMLElement | null = null
let muteBtn: HTMLButtonElement | null = null

function updateMuteButton() {
	if (!muteBtn) return
	const muted = getMuted()
	muteBtn.textContent = muted ? '🔇' : '🔊'
	muteBtn.classList.toggle('muted', muted)
}

export function initHUD() {
	speedText = document.getElementById('speed-text')
	speedFill = document.getElementById('speed-fill')
	muteBtn = document.getElementById('mute-btn') as HTMLButtonElement

	// Mute button click
	muteBtn?.addEventListener('click', () => {
		if (getMuted()) uiClick.play() // Play before unmuting
		toggleMute()
		if (!getMuted()) uiClick.play() // Play after unmuting
		updateMuteButton()
	})

	// M key to toggle mute
	window.addEventListener('keydown', (e) => {
		if (e.code === 'KeyM' && !e.repeat) {
			if (getMuted()) uiClick.play()
			toggleMute()
			if (!getMuted()) uiClick.play()
			updateMuteButton()
		}
	})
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
