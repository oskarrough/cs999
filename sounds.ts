import {Howl} from 'howler'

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

// Looping ambient sound
class AmbientSound {
	private sound: Howl
	private id: number | null = null

	constructor(path: string, volume = 0.3) {
		this.sound = new Howl({
			src: [path],
			volume,
			loop: true
		})
	}

	play() {
		if (this.id === null) {
			this.id = this.sound.play()
		}
	}

	stop() {
		if (this.id !== null) {
			this.sound.stop(this.id)
			this.id = null
		}
	}

	setVolume(vol: number) {
		this.sound.volume(vol)
	}
}

// ========== SOUND DEFINITIONS ==========

// Player sounds
export const jumpSounds = new SoundPool(
	[
		'/assets/sounds/player/Jump/Jump_1.wav',
		'/assets/sounds/player/Jump/Jump_2.wav',
		'/assets/sounds/player/Jump/Jump_3.wav',
		'/assets/sounds/player/Jump/Jump_4.wav'
	],
	0.5
)

export const landingSounds = new SoundPool(
	[
		'/assets/sounds/player/Landing/Landing_1.wav',
		'/assets/sounds/player/Landing/Landing_2.wav',
		'/assets/sounds/player/Landing/Landing_3.wav',
		'/assets/sounds/player/Landing/Landing_4.wav'
	],
	0.4
)

export const footstepsDirt = new SoundPool(
	[
		'/assets/sounds/player/Footsteps/Dirt/Dirt_FS_1.wav',
		'/assets/sounds/player/Footsteps/Dirt/Dirt_FS_2.wav',
		'/assets/sounds/player/Footsteps/Dirt/Dirt_FS_3.wav',
		'/assets/sounds/player/Footsteps/Dirt/Dirt_FS_4.wav',
		'/assets/sounds/player/Footsteps/Dirt/Dirt_FS_5.wav'
	],
	0.3
)

export const footstepsGrass = new SoundPool(
	[
		'/assets/sounds/player/Footsteps/Grass/Grass_FS_1.wav',
		'/assets/sounds/player/Footsteps/Grass/Grass_FS_2.wav',
		'/assets/sounds/player/Footsteps/Grass/Grass_FS_3.wav',
		'/assets/sounds/player/Footsteps/Grass/Grass_FS_4.wav',
		'/assets/sounds/player/Footsteps/Grass/Grass_FS_5.wav'
	],
	0.3
)

export const footstepsWood = new SoundPool(
	[
		'/assets/sounds/player/Footsteps/Wood/Wood_Fs_1.wav',
		'/assets/sounds/player/Footsteps/Wood/Wood_Fs_2.wav',
		'/assets/sounds/player/Footsteps/Wood/Wood_Fs_3.wav',
		'/assets/sounds/player/Footsteps/Wood/Wood_Fs_4.wav',
		'/assets/sounds/player/Footsteps/Wood/Wood_Fs_5.wav'
	],
	0.3
)

export const dodgeSounds = new SoundPool(
	[
		'/assets/sounds/player/Dodge/Dodge_1.wav',
		'/assets/sounds/player/Dodge/Dodge_2.wav',
		'/assets/sounds/player/Dodge/Dodge_3.wav'
	],
	0.5
)

export const attackSounds = new SoundPool(
	[
		'/assets/sounds/player/Attack/Attack_1.wav',
		'/assets/sounds/player/Attack/Attack_2.wav',
		'/assets/sounds/player/Attack/Attack_3.wav',
		'/assets/sounds/player/Attack/Attack_4.wav'
	],
	0.5
)

export const swordSounds = new SoundPool(
	[
		'/assets/sounds/player/Attack/Sword/Sword_1.wav',
		'/assets/sounds/player/Attack/Sword/Sword_2.wav',
		'/assets/sounds/player/Attack/Sword/Sword_3.wav',
		'/assets/sounds/player/Attack/Sword/Sword_4.wav'
	],
	0.5
)

export const hitSounds = new SoundPool(
	[
		'/assets/sounds/player/Hit/Hit_1.wav',
		'/assets/sounds/player/Hit/Hit_2.wav',
		'/assets/sounds/player/Hit/Hit_3.wav',
		'/assets/sounds/player/Hit/Hit_4.wav'
	],
	0.5
)

// Abilities
export const grabSound = new SoundPool(
	['/assets/sounds/player/Abillities/grab_1.wav'],
	0.5
)
export const shakeSound = new SoundPool(
	['/assets/sounds/player/Abillities/shake_1.wav'],
	0.5
)
export const throwSounds = new SoundPool(
	[
		'/assets/sounds/player/Abillities/throw_1.wav',
		'/assets/sounds/player/Abillities/throw_2.wav'
	],
	0.5
)

// Game sounds
export const collectibleSounds = new SoundPool(
	[
		'/assets/sounds/game/Colectible/Collectible_1.wav',
		'/assets/sounds/game/Colectible/Collectible_2.wav',
		'/assets/sounds/game/Colectible/Collectible_3.wav'
	],
	0.6
)

export const winSounds = new SoundPool(
	[
		'/assets/sounds/game/Win/Win_1.wav',
		'/assets/sounds/game/Win/Win_2.wav',
		'/assets/sounds/game/Win/Win_3.wav',
		'/assets/sounds/game/Win/Win_4.wav',
		'/assets/sounds/game/Win/Win_5.wav'
	],
	0.7
)

export const looseSounds = new SoundPool(
	[
		'/assets/sounds/game/Loose/Loose_1.wav',
		'/assets/sounds/game/Loose/Loose_2.wav',
		'/assets/sounds/game/Loose/Loose_3.wav',
		'/assets/sounds/game/Loose/Loose_4.wav'
	],
	0.6
)

export const chestSounds = new SoundPool(
	[
		'/assets/sounds/game/Chest and Doors/Chest_1.wav',
		'/assets/sounds/game/Chest and Doors/Chest_2.wav'
	],
	0.5
)

export const doorOpenSound = new SoundPool(
	['/assets/sounds/game/Chest and Doors/Door_Open.wav'],
	0.5
)
export const doorCloseSound = new SoundPool(
	['/assets/sounds/game/Chest and Doors/Door_Close.wav'],
	0.5
)

export const buySounds = new SoundPool(
	['/assets/sounds/game/Shop/Buy_1.wav'],
	0.5
)
export const cashSounds = new SoundPool(
	[
		'/assets/sounds/game/Shop/Cash_1.wav',
		'/assets/sounds/game/Shop/Cash_2.wav'
	],
	0.5
)

// Monster sounds
export const monsterBiteSounds = new SoundPool(
	[
		'/assets/sounds/game/Monster/monster_bite_1wav.wav',
		'/assets/sounds/game/Monster/monster_bite_2.wav'
	],
	0.5
)

export const monsterDeadSounds = new SoundPool(
	[
		'/assets/sounds/game/Monster/monster_dead_1.wav',
		'/assets/sounds/game/Monster/monster_dead_2.wav',
		'/assets/sounds/game/Monster/monster_dead_3.wav'
	],
	0.5
)

export const monsterHitSounds = new SoundPool(
	[
		'/assets/sounds/game/Monster/monster_hit_1.wav',
		'/assets/sounds/game/Monster/monster_hit_2.wav'
	],
	0.5
)

// UI sounds
export const buttonSounds = new SoundPool(
	['/assets/sounds/ui/Button_1.wav', '/assets/sounds/ui/Button_2.wav'],
	0.4
)

export const confirmSounds = new SoundPool(
	['/assets/sounds/ui/Confirm_1.wav', '/assets/sounds/ui/Confirm_2.wav'],
	0.4
)

export const errorSounds = new SoundPool(
	['/assets/sounds/ui/Error_1.wav', '/assets/sounds/ui/Error_2.wav'],
	0.4
)

export const hoverSound = new SoundPool(['/assets/sounds/ui/Hover_1.wav'], 0.2)

export const popupSounds = new SoundPool(
	['/assets/sounds/ui/PopUp_1.wav', '/assets/sounds/ui/PopUp_2.wav'],
	0.4
)

// Ambience
export const forestAmbience = new AmbientSound(
	'/assets/sounds/game/Ambience/Forest_Ambience_Loop.wav',
	0.2
)
export const seaAmbience = new AmbientSound(
	'/assets/sounds/game/Ambience/Sea_Ambience_Loop.wav',
	0.2
)
export const riverAmbience = new AmbientSound(
	'/assets/sounds/game/Ambience/River_Ambience_Loop.wav',
	0.2
)
export const grasslandAmbience = new AmbientSound(
	'/assets/sounds/game/Ambience/Grassland_Ambience_Loop.wav',
	0.2
)
export const mountainAmbience = new AmbientSound(
	'/assets/sounds/game/Ambience/Mountain_Ambience_Loop.wav',
	0.2
)
export const cityAmbience = new AmbientSound(
	'/assets/sounds/game/Ambience/City_Ambience_Loop.wav',
	0.2
)
