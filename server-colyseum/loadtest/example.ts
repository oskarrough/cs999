import {cli, type Options} from '@colyseus/loadtest'
import {Client, type Room} from 'colyseus.js'

export async function main(options: Options) {
	const client = new Client(options.endpoint)
	const room: Room = await client.joinOrCreate(options.roomName, {
		// your join options here...
	})

	console.log('joined successfully!')

	room.onMessage('message-type', (payload) => {
		// logic
	})

	room.onStateChange((state) => {
		console.log('state change:', state)
	})

	room.onLeave((code) => {
		console.log('left')
	})
}

cli(main)
