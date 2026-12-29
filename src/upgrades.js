const NUMBER_ACTIONS = [
	'setconnection',
	'setconnection-bidirectional',
	'setextendedconnection',
	'setconnection-portmode',
	'setconnection-bidirectional-portmode',
]

// Companion counts how many of these have run, so only ever append to this list
export const UpgradeScripts = [
	// 2.0.0: CPU and CON numbers were text, and an empty number was sent as 0
	(_context, { actions }) => {
		const result = { updatedConfig: null, updatedActions: [], updatedFeedbacks: [] }
		for (const action of actions) {
			const { options } = action
			const before = JSON.stringify(options)
			delete options['refresh-extender']
			if (NUMBER_ACTIONS.includes(action.actionId)) {
				for (const id of ['cpu', 'con']) {
					options[id] ??= { isExpression: false, value: 0 }
					if (!options[id].isExpression) options[id].value = parseInt(options[id].value) || 0
				}
			}
			if (options.mode && !options.mode.isExpression) options.mode.value = String(options.mode.value)
			if (JSON.stringify(options) !== before) result.updatedActions.push(action)
		}
		return result
	},
]
