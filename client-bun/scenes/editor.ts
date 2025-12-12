import type RAPIER from '@dimforge/rapier3d-compat'
import * as THREE from 'three'
import {TransformControls} from 'three/examples/jsm/controls/TransformControls.js'
import {Pane} from 'tweakpane'
import {config} from '../config'
import {
	clearLevel,
	loadLevelData,
	removeObject,
	serializeLevel
} from '../levels'
import {createJumpPad} from '../nodes/jumppad'
import {createPlatform} from '../nodes/platform'
import {resetPlayerVelocity} from '../nodes/player'
import {createSpawnPoint} from '../nodes/spawn'
import {type EditorObject, editorObjects, type LevelData} from '../types'

// Editor state
export let isEditMode = false
let selectedObject: EditorObject | null = null
let selectedObjectType: 'platform' | 'ramp' | 'jumppad' | 'spawnpoint' =
	'platform'
let ghostMesh: THREE.Mesh | null = null
let isTransformDragging = false

// These will be set in initEditor
let pane: Pane
let selectedFolder: any
let levelListBlade: any
let transformControls: TransformControls
const levelState = {name: 'my-level', selectedLevel: ''}

// Game imports
let scene: THREE.Scene
let camera: THREE.PerspectiveCamera
let renderer: THREE.WebGLRenderer
let ground: THREE.Mesh
let world: RAPIER.World
let RAPIERModule: typeof RAPIER
let _playerBody: RAPIER.RigidBody
let setEditMode: (enabled: boolean) => void

// Raycaster for mouse picking
const raycaster = new THREE.Raycaster()
const mouse = new THREE.Vector2()

// ========== EDIT MODE TOGGLE ==========

export function toggleEditMode() {
	isEditMode = !isEditMode
	setEditMode(isEditMode)
	pane.hidden = !isEditMode

	// Toggle editor help visibility
	const editorHelp = document.getElementById('editor-help')
	if (editorHelp) editorHelp.style.display = isEditMode ? 'block' : 'none'

	if (isEditMode) {
		// Exit pointer lock, show cursor
		document.exitPointerLock()
		createGhostMesh()

		// Reset player velocity when entering edit mode
		resetPlayerVelocity()
	} else {
		// Hide ghost mesh
		if (ghostMesh) {
			scene.remove(ghostMesh)
			ghostMesh = null
		}
		deselectObject()
	}
}

// ========== GHOST MESH (preview) ==========

function createGhostMesh() {
	if (ghostMesh) scene.remove(ghostMesh)

	let geometry: THREE.BufferGeometry
	let color: number

	switch (selectedObjectType) {
		case 'platform':
			geometry = new THREE.BoxGeometry(4, 0.5, 4)
			color = 0x666666
			break
		case 'jumppad':
			geometry = new THREE.CylinderGeometry(1, 1, 0.3, 16)
			color = 0xff6600
			break
		case 'spawnpoint':
			geometry = new THREE.ConeGeometry(0.5, 1.5, 8)
			color = 0x00ff00
			break
		default:
			geometry = new THREE.BoxGeometry(4, 0.5, 4)
			color = 0x666666
	}

	const material = new THREE.MeshStandardMaterial({
		color,
		transparent: true,
		opacity: 0.5
	})
	ghostMesh = new THREE.Mesh(geometry, material)
	ghostMesh.visible = false
	scene.add(ghostMesh)
}

function updateGhostMesh() {
	createGhostMesh()
}

// ========== OBJECT SELECTION ==========

function selectObject(obj: EditorObject) {
	deselectObject()
	selectedObject = obj

	// Highlight selected object
	const material = obj.mesh.material as THREE.MeshStandardMaterial
	material.emissive.setHex(0x333333)

	// Show transform controls
	transformControls.attach(obj.mesh)

	// Update selected folder
	updateSelectedFolder()
}

function deselectObject() {
	if (selectedObject) {
		const material = selectedObject.mesh.material as THREE.MeshStandardMaterial
		material.emissive.setHex(0x000000)
		selectedObject = null
	}
	transformControls?.detach()
	if (selectedFolder) selectedFolder.hidden = true
}

function updateSelectedFolder() {
	if (!selectedObject) return

	// Clear existing bindings
	while (selectedFolder.children.length > 0) {
		selectedFolder.remove(selectedFolder.children[0])
	}

	selectedFolder.hidden = false
	selectedFolder.title = `Selected: ${selectedObject.type}`

	// Position (read-only, updated by gizmo)
	const posObj = {
		x: selectedObject.mesh.position.x,
		y: selectedObject.mesh.position.y,
		z: selectedObject.mesh.position.z
	}
	selectedFolder
		.addBinding(posObj, 'x', {label: 'Pos X', step: 0.1})
		.on('change', (ev: {value: number}) => {
			if (!selectedObject) return
			selectedObject.mesh.position.x = ev.value
			syncPhysicsBody(selectedObject)
		})
	selectedFolder
		.addBinding(posObj, 'y', {label: 'Pos Y', step: 0.1})
		.on('change', (ev: {value: number}) => {
			if (!selectedObject) return
			selectedObject.mesh.position.y = ev.value
			syncPhysicsBody(selectedObject)
		})
	selectedFolder
		.addBinding(posObj, 'z', {label: 'Pos Z', step: 0.1})
		.on('change', (ev: {value: number}) => {
			if (!selectedObject) return
			selectedObject.mesh.position.z = ev.value
			syncPhysicsBody(selectedObject)
		})

	// Delete button
	selectedFolder.addButton({title: 'Delete'}).on('click', () => {
		if (selectedObject) {
			removeObject(selectedObject.id, world, scene)
			deselectObject()
		}
	})
}

function syncPhysicsBody(obj: EditorObject) {
	if (obj.body) {
		obj.body.setTranslation(
			{x: obj.mesh.position.x, y: obj.mesh.position.y, z: obj.mesh.position.z},
			true
		)
	}
}

// ========== MOUSE HANDLERS ==========

function onMouseMove(event: MouseEvent) {
	if (!isEditMode) return

	mouse.x = (event.clientX / window.innerWidth) * 2 - 1
	mouse.y = -(event.clientY / window.innerHeight) * 2 + 1

	// Update ghost mesh position
	if (ghostMesh && !selectedObject) {
		raycaster.setFromCamera(mouse, camera)
		const intersects = raycaster.intersectObject(ground)

		if (intersects.length > 0) {
			ghostMesh.visible = true
			ghostMesh.position.copy(intersects[0].point)
			ghostMesh.position.y += 0.25 // Offset above ground
		} else {
			ghostMesh.visible = false
		}
	}
}

function onMouseClick(event: MouseEvent) {
	if (!isEditMode) return
	if (isTransformDragging) return

	mouse.x = (event.clientX / window.innerWidth) * 2 - 1
	mouse.y = -(event.clientY / window.innerHeight) * 2 + 1

	raycaster.setFromCamera(mouse, camera)

	// Check if clicking on an existing object
	const objectMeshes = editorObjects.map((o) => o.mesh)
	const intersects = raycaster.intersectObjects(objectMeshes)

	if (intersects.length > 0) {
		const clickedMesh = intersects[0].object as THREE.Mesh
		const obj = editorObjects.find((o) => o.mesh === clickedMesh)
		if (obj) {
			selectObject(obj)
			return
		}
	}

	// If no object clicked, place new object on ground
	const groundIntersects = raycaster.intersectObject(ground)
	if (groundIntersects.length > 0) {
		const pos = groundIntersects[0].point
		placeObject(pos.x, pos.y + 0.25, pos.z)
		deselectObject()
	}
}

function placeObject(x: number, y: number, z: number) {
	switch (selectedObjectType) {
		case 'platform':
			createPlatform(world, RAPIERModule, scene, x, y, z, 4, 0.5, 4)
			break
		case 'jumppad':
			createJumpPad(world, RAPIERModule, scene, x, y, z, 15)
			break
		case 'spawnpoint':
			createSpawnPoint(scene, x, y, z)
			break
	}
}

function onKeyDown(event: KeyboardEvent) {
	if (event.key === 'Tab') {
		event.preventDefault()
		toggleEditMode()
	}

	if (!isEditMode) return

	// Delete selected object
	if (event.key === 'Delete' || event.key === 'Backspace') {
		if (selectedObject) {
			removeObject(selectedObject.id, world, scene)
			deselectObject()
		}
	}

	// Transform mode shortcuts
	if (event.key === 'g') transformControls?.setMode('translate')
	if (event.key === 'r') transformControls?.setMode('rotate')
	if (event.key === 's') transformControls?.setMode('scale')
}

// ========== INITIALIZATION ==========

export function initEditor(gameExports: {
	config: typeof import('../config').config
	scene: THREE.Scene
	camera: THREE.PerspectiveCamera
	renderer: THREE.WebGLRenderer
	ground: THREE.Mesh
	world: RAPIER.World
	RAPIER: typeof RAPIER
	playerBody: RAPIER.RigidBody
	setEditMode: (enabled: boolean) => void
}) {
	// Store game exports
	scene = gameExports.scene
	camera = gameExports.camera
	renderer = gameExports.renderer
	ground = gameExports.ground
	world = gameExports.world
	RAPIERModule = gameExports.RAPIER
	_playerBody = gameExports.playerBody
	setEditMode = gameExports.setEditMode

	// Create Tweakpane
	pane = new Pane({title: 'Game Editor'})
	pane.hidden = true

	// Movement folder
	const movementFolder = pane.addFolder({title: 'Movement'})
	movementFolder.addBinding(config.movement, 'groundAccel', {
		min: 1,
		max: 100,
		step: 1
	})
	movementFolder.addBinding(config.movement, 'airAccel', {
		min: 1,
		max: 50,
		step: 1
	})
	movementFolder.addBinding(config.movement, 'friction', {
		min: 0,
		max: 20,
		step: 0.5
	})
	movementFolder.addBinding(config.movement, 'maxSpeed', {
		min: 1,
		max: 30,
		step: 0.5
	})
	movementFolder.addBinding(config.movement, 'jumpVelocity', {
		min: 1,
		max: 20,
		step: 0.5
	})

	// Camera folder
	const cameraFolder = pane.addFolder({title: 'Camera'})
	cameraFolder.addBinding(config.camera, 'distance', {
		min: 1,
		max: 20,
		step: 0.5
	})
	cameraFolder.addBinding(config.camera, 'height', {min: 0, max: 10, step: 0.5})
	cameraFolder.addBinding(config.camera, 'sensitivity', {
		min: 0.0005,
		max: 0.01,
		step: 0.0005
	})

	// Network folder
	const networkFolder = pane.addFolder({title: 'Network'})
	networkFolder.addBinding(config.network, 'interpolationSpeed', {
		min: 1,
		max: 50,
		step: 1,
		label: 'Interp Speed'
	})
	networkFolder.addBinding(config.network, 'reconciliationThreshold', {
		min: 0.01,
		max: 1,
		step: 0.01,
		label: 'Reconcile Thresh'
	})
	networkFolder.addBinding(config.network, 'snapThreshold', {
		min: 0.5,
		max: 10,
		step: 0.5,
		label: 'Snap Thresh'
	})

	// Visuals folder
	const visualsFolder = pane.addFolder({title: 'Visuals'})
	visualsFolder
		.addBinding(config.visuals, 'skyColor', {view: 'color'})
		.on('change', (ev) => {
			scene.background = new THREE.Color(ev.value)
		})
	visualsFolder
		.addBinding(config.visuals, 'groundColor', {view: 'color'})
		.on('change', (ev) => {
			;(ground.material as THREE.MeshStandardMaterial).color.setHex(ev.value)
		})

	// Object placement folder
	const placementFolder = pane.addFolder({title: 'Place Object'})
	placementFolder
		.addBlade({
			view: 'list',
			label: 'Type',
			options: [
				{text: 'Platform', value: 'platform'},
				{text: 'Jump Pad', value: 'jumppad'},
				{text: 'Spawn Point', value: 'spawnpoint'}
			],
			value: 'platform'
		})
		.on('change', (ev) => {
			selectedObjectType = ev.value as typeof selectedObjectType
			updateGhostMesh()
		})

	// Selected object folder
	selectedFolder = pane.addFolder({title: 'Selected Object'})
	selectedFolder.hidden = true

	// Save/Load folder
	const saveLoadFolder = pane.addFolder({title: 'Save/Load'})
	saveLoadFolder.addBinding(levelState, 'name', {label: 'Level Name'})
	saveLoadFolder.addButton({title: 'Save Level'}).on('click', saveLevel)
	saveLoadFolder
		.addButton({title: 'Load Levels List'})
		.on('click', refreshLevelsList)
	levelListBlade = saveLoadFolder.addBlade({
		view: 'list',
		label: 'Load',
		options: [{text: '(none)', value: ''}],
		value: ''
	}) as any
	levelListBlade.on('change', (ev: any) => {
		if (ev.value) {
			loadLevel(ev.value)
		}
	})
	saveLoadFolder.addButton({title: 'Clear Level'}).on('click', () => {
		clearLevel(world, scene)
	})

	// Create transform controls
	transformControls = new TransformControls(camera, renderer.domElement)
	transformControls.addEventListener('change', () => {
		if (selectedObject) {
			syncPhysicsBody(selectedObject)
		}
	})
	transformControls.addEventListener('dragging-changed', (event) => {
		isTransformDragging = event.value
	})
	scene.add(transformControls.getHelper())

	// Event listeners
	window.addEventListener('mousemove', onMouseMove)
	window.addEventListener('click', onMouseClick)
	window.addEventListener('keydown', onKeyDown)

	// Load initial levels list
	refreshLevelsList()
}

// ========== SAVE/LOAD ==========

async function saveLevel() {
	const data = serializeLevel(levelState.name)
	try {
		const res = await fetch(
			`/api/levels/${encodeURIComponent(levelState.name)}`,
			{
				method: 'POST',
				headers: {'Content-Type': 'application/json'},
				body: JSON.stringify(data)
			}
		)
		if (res.ok) {
			console.log(`Saved level: ${levelState.name}`)
			refreshLevelsList()
		} else {
			console.error('Failed to save level')
		}
	} catch (e) {
		console.error('Failed to save level:', e)
	}
}

async function refreshLevelsList() {
	try {
		const res = await fetch('/api/levels')
		const levelsList = await res.json()
		const options = [
			{text: '(none)', value: ''},
			...levelsList.map((name: string) => ({text: name, value: name}))
		]
		levelListBlade.options = options
	} catch (e) {
		console.error('Failed to fetch levels:', e)
	}
}

async function loadLevel(name: string) {
	try {
		const res = await fetch(`/api/levels/${encodeURIComponent(name)}`)
		if (!res.ok) {
			console.error('Level not found')
			return
		}
		const data: LevelData = await res.json()

		// Load level data
		loadLevelData(data, world, RAPIERModule, scene)

		// Update level name
		levelState.name = name
		pane.refresh()

		console.log(`Loaded level: ${name}`)
	} catch (e) {
		console.error('Failed to load level:', e)
	}
}
