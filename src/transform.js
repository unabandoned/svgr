import { expandState } from './state.js'
import { loadConfig } from './config.js'
import { resolvePlugin, getPlugins } from './plugins.js'

const run = (code, config, state) => {
  const expandedState = expandState(state)
  const plugins = getPlugins(config, state).map(resolvePlugin)
  let nextCode = String(code).replace('\0', '')
  for (const plugin of plugins) {
    nextCode = plugin(nextCode, config, expandedState)
  }
  return nextCode
}

export const transform = async (code, config = {}, state = {}) => {
  config = await loadConfig(config, state)
  return run(code, config, state)
}

transform.sync = (code, config = {}, state = {}) => {
  config = loadConfig.sync(config, state)
  return run(code, config, state)
}
