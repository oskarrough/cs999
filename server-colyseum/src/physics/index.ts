// Physics module exports
// Toggle USE_RAPIER to switch between implementations

export const USE_RAPIER = true // Set to false to use manual physics fallback

export {ManualPhysics} from './ManualPhysics'
export type {PhysicsWorld} from './PhysicsWorld'
export {RapierPhysics} from './RapierPhysics'
export {PHYSICS} from './types'
export type {PlayerInput, PlayerPhysicsState, Vec3} from './types'

// Factory function to create the appropriate physics world
export async function createPhysicsWorld(): Promise<
	import('./PhysicsWorld').PhysicsWorld
> {
	if (USE_RAPIER) {
		const {RapierPhysics} = await import('./RapierPhysics')
		const physics = new RapierPhysics()
		await physics.init()
		return physics
	} else {
		const {ManualPhysics} = await import('./ManualPhysics')
		const physics = new ManualPhysics()
		await physics.init()
		return physics
	}
}
