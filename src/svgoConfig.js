import { cosmiconfigSync } from 'cosmiconfig'

const explorer = cosmiconfigSync('svgo', {
  // Look in every parent directory, not only next to the SVG.
  searchStrategy: 'global',
  searchPlaces: [
    'package.json',
    '.svgorc',
    '.svgorc.js',
    '.svgorc.json',
    '.svgorc.yaml',
    '.svgorc.yml',
    'svgo.config.js',
    'svgo.config.cjs',
    '.svgo.yml',
  ],
  transform: (result) => result && result.config,
  cache: true,
})

const getSvgoConfigFromSvgrConfig = (config) => {
  const params = { overrides: {} }
  if (config.native) {
    params.overrides.inlineStyles = {
      onlyMatchedOnce: false,
    }
  }

  return {
    plugins: [
      {
        name: 'preset-default',
        params,
      },
      // Both were part of preset-default until SVGO 4. Without them every
      // component would gain a tooltip from the title its editor wrote.
      'removeTitle',
      ...(config.icon || config.dimensions === false ? [] : ['removeViewBox']),
      'prefixIds',
    ],
  }
}

/**
 * SVGO 4 took `removeViewBox` and `removeTitle` out of preset-default, and
 * warns on every file about a config that still turns them off there. Such a
 * config already gets what it asks for, so drop those two overrides.
 */
const dropObsoleteOverrides = (svgoConfig) => {
  if (!Array.isArray(svgoConfig.plugins)) return svgoConfig

  return {
    ...svgoConfig,
    plugins: svgoConfig.plugins.map((plugin) => {
      const overrides = plugin?.params?.overrides
      if (plugin?.name !== 'preset-default' || !overrides) return plugin

      return {
        ...plugin,
        params: {
          ...plugin.params,
          overrides: Object.fromEntries(
            Object.entries(overrides).filter(
              ([name, value]) =>
                value !== false ||
                (name !== 'removeViewBox' && name !== 'removeTitle'),
            ),
          ),
        },
      }
    }),
  }
}

export const getSvgoConfig = (config, state) => {
  const cwd = state.filePath || process.cwd()
  if (config.svgoConfig) return dropObsoleteOverrides(config.svgoConfig)
  if (config.runtimeConfig) {
    const userConfig = explorer.search(cwd)
    if (userConfig) return dropObsoleteOverrides(userConfig)
  }
  return getSvgoConfigFromSvgrConfig(config)
}
