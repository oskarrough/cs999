import {type Client, Room} from '@colyseus/core'
import {
	createPhysicsWorld,
	type PhysicsWorld,
	type PlayerInput,
	USE_RAPIER
} from '../physics'
import {MyRoomState, PlayerState} from './schema/MyRoomState'
import {Vector3} from './schema/PlayerState'

// Input message from client
interface InputMessage {
	w: boolean
	a: boolean
	s: boolean
	d: boolean
	jump: boolean
	yaw: number
	pitch: number
	seq: number
}

export class MyRoom extends Room<MyRoomState> {
	maxClients = 4

	// Physics world (Rapier or Manual based on config)
	private physics!: PhysicsWorld

	// Store latest input per player
	private lastInputs = new Map<string, InputMessage>()

	// Bot player for testing interpolation
	private botId = 'bot-player'
	private botTime = 0

	// Player numbering
	private nextPlayerIndex = 1

	async onCreate(_options: unknown) {
		this.setState(new MyRoomState())

		// Initialize physics world
		this.physics = await createPhysicsWorld()
		console.log(`[MyRoom] Using ${USE_RAPIER ? 'Rapier' : 'Manual'} physics`)

		// Increase state sync rate from default 50ms (20fps) to ~33ms (30fps)
		this.setPatchRate(1000 / 30)

		// Fixed timestep physics at 60fps
		this.setSimulationInterval((deltaTime) => this.update(deltaTime), 1000 / 60)

		// Handle input messages
		this.onMessage('input', (client, message: InputMessage) => {
			this.handleInput(client.sessionId, message)
		})

		// Spawn a bot player for testing interpolation
		this.spawnBot()
	}

	private spawnBot() {
		const bot = new PlayerState()
		bot.position = new Vector3()
		bot.position.x = 5
		bot.position.y = 0.5
		bot.position.z = 0
		bot.velocity = new Vector3()
		bot.name = 'Bot'
		bot.playerIndex = 0
		this.state.players.set(this.botId, bot)
	}

	private updateBot(delta: number) {
		const bot = this.state.players.get(this.botId)
		if (!bot) return

		this.botTime += delta

		// Figure-8 pattern with bouncing
		const speed = 4
		const radius = 6
		const bounceHeight = 3
		const bounceFreq = 2

		// Figure-8: x = sin(t), z = sin(2t)/2
		const t = this.botTime * speed * 0.3
		const targetX = Math.sin(t) * radius
		const targetZ = Math.sin(t * 2) * (radius / 2)

		// Velocity towards target (for interpolation on client)
		bot.velocity.x = (targetX - bot.position.x) * 5
		bot.velocity.z = (targetZ - bot.position.z) * 5
		bot.velocity.y = Math.cos(this.botTime * bounceFreq * Math.PI) * bounceHeight

		// Update position
		bot.position.x = targetX
		bot.position.z = targetZ
		bot.position.y = 0.5 + Math.abs(Math.sin(this.botTime * bounceFreq * Math.PI)) * bounceHeight

		// Rotate to face movement direction
		bot.yaw = Math.atan2(bot.velocity.x, bot.velocity.z)
		bot.isGrounded = bot.position.y <= 0.6
	}

	onJoin(client: Client, options: {name?: string}) {
		console.log(client.sessionId, 'joined!')

		// Create player state
		const player = new PlayerState()
		player.position = new Vector3()
		player.position.x = 0
		player.position.y = 3 // Spawn above ground
		player.position.z = 0
		player.velocity = new Vector3()
		player.playerIndex = this.nextPlayerIndex++
		player.name = options.name || `Player ${player.playerIndex}`

		this.state.players.set(client.sessionId, player)

		// Create physics body for player
		this.physics.createPlayer(client.sessionId, {x: 0, y: 3, z: 0})
	}

	onLeave(client: Client, _consented: boolean) {
		console.log(client.sessionId, 'left!')
		this.state.players.delete(client.sessionId)
		this.lastInputs.delete(client.sessionId)
		this.physics.removePlayer(client.sessionId)
	}

	private handleInput(sessionId: string, input: InputMessage) {
		// Store latest input for this player
		this.lastInputs.set(sessionId, input)

		// Update look direction immediately
		const player = this.state.players.get(sessionId)
		if (player) {
			player.yaw = input.yaw
			player.pitch = input.pitch
		}
	}

	private update(deltaMs: number) {
		const delta = deltaMs / 1000

		// Update bot player
		this.updateBot(delta)

		// Process each player's physics
		this.state.players.forEach((player, sessionId) => {
			// Skip bot - handled separately
			if (sessionId === this.botId) return

			const input = this.lastInputs.get(sessionId)

			// Convert to physics input format
			const physicsInput: PlayerInput | null = input
				? {
						w: input.w,
						a: input.a,
						s: input.s,
						d: input.d,
						jump: input.jump,
						yaw: input.yaw,
						pitch: input.pitch
					}
				: null

			// Step this player's physics
			this.physics.stepPlayer(sessionId, physicsInput, delta)
		})

		// Step the physics world (handles collisions, jump pads, etc.)
		this.physics.step(delta)

		// Sync physics state back to player state for network broadcast
		this.state.players.forEach((player, sessionId) => {
			// Skip bot
			if (sessionId === this.botId) return

			const state = this.physics.getPlayerState(sessionId)
			if (!state) return

			// Update position
			player.position.x = state.position.x
			player.position.y = state.position.y
			player.position.z = state.position.z

			// Update velocity
			player.velocity.x = state.velocity.x
			player.velocity.y = state.velocity.y
			player.velocity.z = state.velocity.z

			// Update grounded state
			player.isGrounded = state.isGrounded
		})
	}

	onDispose() {
		console.log('room', this.roomId, 'disposing...')
	}
}
