import type RAPIER from '@dimforge/rapier3d-compat'
import type * as THREE from 'three'

// Editor object types
export type ObjectType = 'platform' | 'ramp' | 'jumppad' | 'spawnpoint'

export interface EditorObject {
	id: string
	type: ObjectType
	mesh: THREE.Mesh
	body: RAPIER.RigidBody | null
	props: Record<string, unknown>
}

// Global registry of all editor objects
export const editorObjects: EditorObject[] = []

let nextId = 1
export function generateId(type: string): string {
	return `${type}-${nextId++}`
}

// Level data format for save/load
export interface LevelData {
	name: string
	globals: {
		gravity: number
		jumpVelocity: number
		groundAccel: number
		airAccel: number
		maxSpeed: number
		skyColor: string
	}
	objects: Array<{
		id: string
		type: string
		position: [number, number, number]
		rotation?: [number, number, number]
		scale?: [number, number, number]
		color?: string
		force?: number
	}>
	spawnPoint: [number, number, number]
}
