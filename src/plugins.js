import { createRequire } from 'node:module'
import jsx from './jsx.js'
import svgo from './svgo.js'

const require = createRequire(import.meta.url)

const DEFAULT_PLUGINS = []

export const getPlugins = (config, state) => {
  if (config.plugins) {
    return config.plugins
  }

  if (state.caller?.defaultPlugins) {
    return state.caller.defaultPlugins
  }

  return DEFAULT_PLUGINS
}

export const resolvePlugin = (plugin) => {
  if (typeof plugin === 'function') {
    return plugin
  }

  if (typeof plugin === 'string') {
    return loadPlugin(plugin)
  }

  throw new Error(`Invalid plugin "${plugin}"`)
}

// Upstream ships these two as packages, and configs name them that way.
const pluginCache = {
  '@svgr/plugin-jsx': jsx,
  '@svgr/plugin-svgo': svgo,
}

const resolveModule = (m) => (m ? m.default || m : null)

export const loadPlugin = (moduleName) => {
  if (pluginCache[moduleName]) {
    return pluginCache[moduleName]
  }

  try {
    const plugin = resolveModule(require(moduleName))
    if (!plugin) {
      throw new Error(`Invalid plugin "${moduleName}"`)
    }
    pluginCache[moduleName] = plugin
    return pluginCache[moduleName]
  } catch (error) {
    throw new Error(
      `Module "${moduleName}" missing. Maybe \`npm install ${moduleName}\` could help!`,
      { cause: error },
    )
  }
}
