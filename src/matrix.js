import { InstanceStatus, TCPHelper } from '@companion-module/base'

const PORT = 5555
const KEEP_ALIVE = 45_000

const ESC = 0x1b
const NAK = 0x15
const REQUEST = 0x5b
const REPLY = 0x5d
const LIST_CPUS = 0x67
const LIST_CONS = 0x68

const LIST_HEADER = 9
const DEVICE_SIZE = 24
const NAME_OFFSET = 4
const NAME_SIZE = 17
const ONLINE_OFFSET = 21

export function buildTelegram(command, values = [0]) {
	const telegram = Buffer.alloc(5 + values.length * 2)
	telegram.set([ESC, REQUEST, command])
	telegram.writeUInt16LE(telegram.length, 3)
	values.forEach((value, i) => telegram.writeUInt16LE(value, 5 + i * 2))
	return telegram
}

/** @returns {{ id: number, name: string }[]} the devices that are online, sorted by name */
function parseDevices(telegram) {
	const devices = []
	for (let i = LIST_HEADER; i + DEVICE_SIZE <= telegram.length; i += DEVICE_SIZE) {
		if (telegram[i + ONLINE_OFFSET] === 0) continue
		const name = telegram.toString('latin1', i + NAME_OFFSET, i + NAME_OFFSET + NAME_SIZE)
		devices.push({ id: telegram.readUInt16LE(i), name: name.split('\0')[0].trim() })
	}
	return devices.sort((a, b) => a.name.localeCompare(b.name) || a.id - b.id)
}

export class Matrix {
	/** @type {{ id: number, name: string }[]} */
	cpus = []
	/** @type {{ id: number, name: string }[]} */
	cons = []

	#tcp
	#events
	#received = Buffer.alloc(0)
	#keepAlive

	/**
	 * @param {{ host: string, keepAlive: boolean }} options
	 * @param {{ onStatus: Function, onLog: Function, onDevices: Function }} events
	 */
	constructor({ host, keepAlive }, events) {
		this.#events = events
		if (!host) {
			events.onStatus(InstanceStatus.BadConfig, 'Enter the address of the matrix')
			return
		}
		events.onStatus(InstanceStatus.Connecting)
		this.#tcp = new TCPHelper(host, PORT)
		this.#tcp.on('status_change', (status, message) => events.onStatus(status, message))
		this.#tcp.on('error', (err) => events.onStatus(InstanceStatus.ConnectionFailure, err.message))
		this.#tcp.on('connect', () => {
			this.#received = Buffer.alloc(0)
			this.refreshDevices()
		})
		this.#tcp.on('data', (data) => this.#receive(data))
		if (keepAlive) {
			this.#keepAlive = setInterval(() => {
				if (this.#tcp.isConnected) this.#send(LIST_CONS)
			}, KEEP_ALIVE)
		}
	}

	destroy() {
		clearInterval(this.#keepAlive)
		this.#tcp?.destroy()
	}

	refreshDevices() {
		this.#send(LIST_CONS)
		this.#send(LIST_CPUS)
	}

	connectCpuToCon(cpu, con) {
		this.#send(0x49, [con, cpu])
	}

	connectBidirectional(cpu, con) {
		this.#send(0x50, [cpu, con])
	}

	/** @param {number} mode 0: full access, 1: video only, 3: private */
	connectExtended(cpu, con, mode) {
		this.#send(0x62, [cpu, con, mode])
	}

	connectCpuPortToConPort(cpuPort, conPort) {
		this.#send(0x46, [conPort, cpuPort])
	}

	connectPortsBidirectional(cpuPort, conPort) {
		this.#send(0x43, [conPort, cpuPort])
	}

	#send(command, values) {
		const telegram = buildTelegram(command, values)
		const hex = telegram.toString('hex')
		if (!this.#tcp?.isConnected) {
			this.#events.onLog('warn', `Not connected, so this was not sent: ${hex}`)
			return
		}
		this.#events.onLog('debug', `Sending ${hex}`)
		this.#tcp.sendAsync(telegram).catch((err) => this.#events.onLog('warn', `Command failed: ${err.message}`))
	}

	#receive(data) {
		this.#received = Buffer.concat([this.#received, data])
		while (this.#received.length) {
			const first = this.#received[0]
			if (first !== ESC) {
				if (first === NAK) this.#events.onLog('warn', 'The matrix refused a command')
				this.#received = this.#received.subarray(1)
				continue
			}
			if (this.#received.length < 5) return
			const kind = this.#received[1]
			const size = this.#received.readUInt16LE(3)
			if ((kind !== REQUEST && kind !== REPLY) || size < 5) {
				this.#received = this.#received.subarray(1)
				continue
			}
			if (this.#received.length < size) return
			this.#handleTelegram(this.#received.subarray(0, size))
			this.#received = this.#received.subarray(size)
		}
	}

	#handleTelegram(telegram) {
		if (telegram[1] !== REPLY) return
		const key = { [LIST_CPUS]: 'cpus', [LIST_CONS]: 'cons' }[telegram[2]]
		if (!key) return
		const devices = parseDevices(telegram)
		if (JSON.stringify(devices) === JSON.stringify(this[key])) return
		this[key] = devices
		this.#events.onDevices()
	}
}
