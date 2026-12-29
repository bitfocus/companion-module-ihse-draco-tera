import { InstanceBase } from '@companion-module/base'
import { getActions } from './actions.js'
import { getConfigFields } from './config.js'
import { Matrix } from './matrix.js'
import { UpgradeScripts } from './upgrades.js'

export { UpgradeScripts }

export default class DracoTeraInstance extends InstanceBase {
	/** @type {Matrix | undefined} */
	device

	async init(config) {
		await this.configUpdated(config)
	}

	async configUpdated(config) {
		await this.destroy()
		this.device = new Matrix(
			{ host: config.host, keepAlive: config.keepAlive },
			{
				onStatus: (status, message) => this.updateStatus(status, message),
				onLog: (level, message) => this.log(level, message),
				onDevices: () => this.setActionDefinitions(getActions(this, this.device)),
			},
		)
		this.setActionDefinitions(getActions(this, this.device))
	}

	async destroy() {
		this.device?.destroy()
		this.device = undefined
	}

	getConfigFields() {
		return getConfigFields()
	}
}
