import assert from 'node:assert/strict'
import { once } from 'node:events'
import net from 'node:net'
import { test } from 'node:test'
import { Matrix, buildTelegram } from '../src/matrix.js'
import { UpgradeScripts } from '../src/upgrades.js'

function deviceList(command, devices) {
	const reply = Buffer.alloc(9 + devices.length * 24)
	reply.set([0x1b, 0x5d, command])
	reply.writeUInt16LE(reply.length, 3)
	reply.writeUInt16LE(devices.length, 5)
	devices.forEach(([id, name, online], i) => {
		reply.writeUInt16LE(id, 9 + i * 24)
		reply.write(name, 13 + i * 24, 'latin1')
		reply[30 + i * 24] = online
	})
	return reply
}

test('telegrams carry their size and low byte first numbers', () => {
	assert.equal(buildTelegram(0x68).toString('hex'), '1b5b6807000000')
	assert.equal(buildTelegram(0x49, [3017, 1012]).toString('hex'), '1b5b490900c90bf403')
})

test('reads device lists that arrive in pieces', async (t) => {
	const server = net.createServer().listen(0, '127.0.0.1')
	await once(server, 'listening')
	const connect = net.Socket.prototype.connect
	t.mock.method(net.Socket.prototype, 'connect', function () {
		return connect.call(this, server.address().port, '127.0.0.1')
	})
	const done = Promise.withResolvers()
	const matrix = new Matrix(
		{ host: '127.0.0.1' },
		{ onStatus: () => {}, onLog: () => {}, onDevices: () => matrix.cpus.length && done.resolve() },
	)
	t.after(() => {
		matrix.destroy()
		server.close()
	})

	const [socket] = await once(server, 'connection')
	const cons = deviceList(0x68, [
		[3002, 'Stage', 4],
		[3003, 'Offline', 0],
		[3001, 'Control room', 4],
	])
	const cpus = deviceList(0x67, [[1001, 'Playback', 1]])
	socket.write(Buffer.concat([Buffer.from([0x06]), cons.subarray(0, 40)]))
	await new Promise((resolve) => setTimeout(resolve, 50))
	socket.write(Buffer.concat([cons.subarray(40), cpus]))
	await done.promise
	assert.deepEqual(matrix.cons, [
		{ id: 3001, name: 'Control room' },
		{ id: 3002, name: 'Stage' },
	])
	assert.deepEqual(matrix.cpus, [{ id: 1001, name: 'Playback' }])
})

test('saved numbers are converted, and empty ones stay 0', () => {
	const value = (v) => ({ isExpression: false, value: v })
	const { updatedActions } = UpgradeScripts[0](
		{ currentConfig: {} },
		{
			config: null,
			feedbacks: [],
			actions: [
				{ actionId: 'setextendedconnection', options: { cpu: value(''), con: value('3001'), mode: value(0) } },
				{ actionId: 'setconnection-namemode', options: { cpu: value(1001), con: value(3001) } },
			],
		},
	)
	assert.deepEqual(updatedActions, [
		{ actionId: 'setextendedconnection', options: { cpu: value(0), con: value(3001), mode: value('0') } },
	])
})
