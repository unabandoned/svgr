import { optimize } from 'svgo'
import { getSvgoConfig } from './svgoConfig.js'

const svgoPlugin = (code, config, state) => {
  if (!config.svgo) return code
  const svgoConfig = getSvgoConfig(config, state)
  const result = optimize(code, { ...svgoConfig, path: state.filePath })
  if (result.modernError) {
    throw result.modernError
  }

  return result.data
}

export default svgoPlugin
