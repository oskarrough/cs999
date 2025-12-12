import {Howl, Howler} from 'howler'

// Global audio state
let isMuted = false

export function setMuted(muted: boolean) {
	isMuted = muted
	Howler.mute(muted)
}

export function getMuted(): boolean {
	return isMuted
}

export function toggleMute(): boolean {
	setMuted(!isMuted)
	return isMuted
}

// Helper to pick a random sound from an array
function randomFrom<T>(arr: T[]): T {
	return arr[Math.floor(Math.random() * arr.length)]
}

// Sound pool for randomized playback
class SoundPool {
	private sounds: Howl[]
	private volume: number

	constructor(paths: string[], volume = 0.5) {
		this.volume = volume
		this.sounds = paths.map(
			(src) =>
				new Howl({
					src: [src],
					volume
				})
		)
	}

	play() {
		randomFrom(this.sounds).play()
	}

	setVolume(vol: number) {
		this.volume = vol
		for (const s of this.sounds) {
			s.volume(vol)
		}
	}
}

// ========== SOUNDS USED IN GAME ==========

export const jumpSounds = new SoundPool(
	[
		'/assets/sounds/player/Jump/Jump_1.webm',
		'/assets/sounds/player/Jump/Jump_2.webm',
		'/assets/sounds/player/Jump/Jump_3.webm',
		'/assets/sounds/player/Jump/Jump_4.webm'
	],
	0.5
)

export const landingSounds = new SoundPool(
	[
		'/assets/sounds/player/Landing/Landing_1.webm',
		'/assets/sounds/player/Landing/Landing_2.webm',
		'/assets/sounds/player/Landing/Landing_3.webm',
		'/assets/sounds/player/Landing/Landing_4.webm'
	],
	0.4
)

export const footstepsDirt = new SoundPool(
	[
		'/assets/sounds/player/Footsteps/Dirt/Dirt_FS_1.webm',
		'/assets/sounds/player/Footsteps/Dirt/Dirt_FS_2.webm',
		'/assets/sounds/player/Footsteps/Dirt/Dirt_FS_3.webm',
		'/assets/sounds/player/Footsteps/Dirt/Dirt_FS_4.webm',
		'/assets/sounds/player/Footsteps/Dirt/Dirt_FS_5.webm'
	],
	0.3
)

// Ambience stub (no files yet)
export const grasslandAmbience = {
	play() {},
	stop() {},
	setVolume(_vol: number) {}
}

// Shoot sounds
export const shootSounds = new SoundPool(
	[
		'/assets/sounds/player/Abillities/throw_1.webm',
		'/assets/sounds/player/Abillities/throw_2.webm'
	],
	0.5
)

// UI sounds
export const uiClick = new Howl({
	src: ['/assets/sounds/ui/Button_1.webm'],
	volume: 0.5
})
