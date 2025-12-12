import {existsSync} from 'node:fs'
import {mkdir, readdir, readFile, writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import index from './index.html'

const LEVELS_DIR = './levels'

// Ensure levels directory exists
if (!existsSync(LEVELS_DIR)) {
	await mkdir(LEVELS_DIR)
}

Bun.serve({
	port: 3000,
	routes: {
		'/': index,

		// Static assets
		'/assets/*': (req) => {
			const url = new URL(req.url)
			const file = Bun.file(`.${url.pathname}`)
			return new Response(file)
		},

		// List all levels
		'/api/levels': {
			GET: async () => {
				try {
					const files = await readdir(LEVELS_DIR)
					const levels = files
						.filter((f) => f.endsWith('.json'))
						.map((f) => f.replace('.json', ''))
					return Response.json(levels)
				} catch {
					return Response.json([])
				}
			}
		}
	},
	async fetch(req) {
		const url = new URL(req.url)

		// Handle /api/levels/:name routes
		const levelMatch = url.pathname.match(/^\/api\/levels\/([^/]+)$/)
		if (levelMatch) {
			const name = decodeURIComponent(levelMatch[1])
			const filePath = join(LEVELS_DIR, `${name}.json`)

			if (req.method === 'GET') {
				try {
					const content = await readFile(filePath, 'utf-8')
					return Response.json(JSON.parse(content))
				} catch {
					return new Response('Level not found', {status: 404})
				}
			}

			if (req.method === 'POST') {
				try {
					const data = await req.json()
					await writeFile(filePath, JSON.stringify(data, null, 2))
					return Response.json({success: true, name})
				} catch (e) {
					return new Response(`Failed to save: ${e}`, {status: 500})
				}
			}

			if (req.method === 'DELETE') {
				try {
					const {unlink} = await import('node:fs/promises')
					await unlink(filePath)
					return Response.json({success: true})
				} catch {
					return new Response('Level not found', {status: 404})
				}
			}
		}

		return new Response('Not found', {status: 404})
	},
	development: {
		hmr: true,
		console: true
	}
})

console.log('Server running at http://localhost:3000')
