const MAX_ID = 65535

const note = (id, label) => ({
	type: 'textinput',
	id,
	label,
	description: 'Only a note for yourself. The number below selects the device.',
	default: '',
})
const number = (id, label) => ({ type: 'number', id, label, default: 0, min: 0, max: MAX_ID })
const mode = {
	type: 'dropdown',
	id: 'mode',
	label: 'Mode',
	default: '0',
	choices: [
		{ id: '0', label: 'Full Access' },
		{ id: '1', label: 'Video Only' },
		{ id: '3', label: 'Private Mode' },
	],
}
const deviceList = (id, label, devices) => ({
	type: 'dropdown',
	id,
	label,
	description: 'You can also enter the number of a device',
	default: devices[0]?.id ?? '',
	choices: devices.map((device) => ({ id: device.id, label: `${device.name} - ${device.id}` })),
	allowCustom: true,
	minChoicesForSearch: 0,
})

export function getActions(instance, { cpus, cons }) {
	const cpuNumber = [note('cpu-device-name', 'CPU Device Name'), number('cpu', 'CPU number')]
	const conNumber = [note('con-device-name', 'CON Device Name'), number('con', 'CON number')]
	const cpuPort = [note('cpu-device-name', 'CPU Device Name'), number('cpu', 'CPU port number')]
	const conPort = [note('con-device-name', 'CON Device Name'), number('con', 'CON port number')]
	const names = [deviceList('cpu', 'CPU', cpus), deviceList('con', 'CON', cons)]

	const action = (name, options, run) => ({
		name,
		options,
		callback: ({ options }) => {
			const [cpu, con] = [options.cpu, options.con].map((id) => (String(id ?? '').trim() === '' ? NaN : Number(id)))
			if (![cpu, con].every((id) => Number.isInteger(id) && id >= 0 && id <= MAX_ID)) {
				instance.log('warn', `${name}: choose a CPU and a CON device`)
				return
			}
			if (instance.device) run(instance.device, cpu, con, Number(options.mode))
		},
	})
	const unidirectional = (device, cpu, con) => device.connectCpuToCon(cpu, con)
	const bidirectional = (device, cpu, con) => device.connectBidirectional(cpu, con)
	const extended = (device, cpu, con, mode) => device.connectExtended(cpu, con, mode)

	return {
		'refresh-extender-list': {
			name: 'Refresh extender list',
			description: 'Reads the CPU and CON device names from the matrix again',
			options: [],
			callback: () => instance.device?.refreshDevices(),
		},
		setconnection: action('Set Connection CPU > CON', [...cpuNumber, ...conNumber], unidirectional),
		'setconnection-bidirectional': action(
			'Set Connection CON > CPU (bidirectional)',
			[...conNumber, ...cpuNumber],
			bidirectional,
		),
		setextendedconnection: action('Set extended connection', [...conNumber, ...cpuNumber, mode], extended),
		'setconnection-portmode': action(
			'Set Connection CPU > CON Port Mode',
			[...cpuPort, ...conPort],
			(device, cpu, con) => device.connectCpuPortToConPort(cpu, con),
		),
		'setconnection-bidirectional-portmode': action(
			'Set Connection CON > CPU (bidirectional) Port Mode',
			[...conPort, ...cpuPort],
			(device, cpu, con) => device.connectPortsBidirectional(cpu, con),
		),
		'setconnection-namemode': action('Set Connection CPU > CON Name Mode', names, unidirectional),
		'setconnection-bidirectional-namemode': action(
			'Set Connection CON > CPU (bidirectional) Name Mode',
			names,
			bidirectional,
		),
		'setextendedconnection-namemode': action('Set extended connection Name Mode', [...names, mode], extended),
	}
}
