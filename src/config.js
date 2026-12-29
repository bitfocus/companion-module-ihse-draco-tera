export function getConfigFields() {
	return [
		{
			type: 'textinput',
			id: 'host',
			label: 'Address of the matrix',
			width: 12,
			default: '192.168.100.99',
			minLength: 1,
		},
		{
			type: 'checkbox',
			id: 'keepAlive',
			label: 'Keep the connection open',
			description: 'Asks the matrix for its CON devices every 45 seconds, since it closes connections that are idle',
			width: 12,
			default: false,
		},
	]
}
