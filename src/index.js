import { callbackify } from 'node:util'
import { transformAsync, createConfigItemSync } from '@babel/core'
import { transform } from './transform.js'
import { normalize } from 'node:path'
import svgo from './svgo.js'
import jsx from './jsx.js'
import presetReact from '@babel/preset-react'
import presetEnv from '@babel/preset-env'
import presetTS from '@babel/preset-typescript'
import pluginTransformReactConstantElements from '@babel/plugin-transform-react-constant-elements'

const babelOptions = {
  babelrc: false,
  configFile: false,
  presets: [
    createConfigItemSync(
      // Babel 8 defaults to the automatic runtime, but the component brings its
      // own `React` import.
      [presetReact, { runtime: 'classic', development: false }],
      { type: 'preset' },
    ),
    createConfigItemSync([presetEnv, { modules: false }], { type: 'preset' }),
  ],
  plugins: [createConfigItemSync(pluginTransformReactConstantElements)],
}

const typeScriptBabelOptions = {
  ...babelOptions,
  presets: [
    ...babelOptions.presets,
    createConfigItemSync(
      [
        presetTS,
        {
          ignoreExtensions: true,
          // The component imports types and values together, for example
          // `import { Ref, forwardRef } from 'react'`.
          onlyRemoveTypeImports: false,
        },
      ],
      { type: 'preset' },
    ),
  ],
}

const transformSvg = callbackify(async (contents, options, state) => {
  const { babel = true, ...config } = options
  const jsCode = await transform(contents, config, state)
  if (!babel) return jsCode
  const result = await transformAsync(
    jsCode,
    options.typescript ? typeScriptBabelOptions : babelOptions,
  )
  if (!result?.code) {
    throw new Error(`Error while transforming using Babel`)
  }
  return result.code
})

function svgrLoader(contents) {
  this.cacheable && this.cacheable()
  const callback = this.async()

  const options = this.getOptions()

  const previousExport = (() => {
    if (contents.startsWith('export ')) return contents
    const exportMatches = contents.match(/^module.exports\s*=\s*(.*)/)
    return exportMatches ? `export default ${exportMatches[1]}` : null
  })()

  const state = {
    caller: {
      name: '@svgr/webpack',
      previousExport,
      defaultPlugins: [svgo, jsx],
    },
    filePath: normalize(this.resourcePath),
  }

  if (!previousExport) {
    transformSvg(contents, options, state, callback)
  } else {
    this.fs.readFile(this.resourcePath, (err, result) => {
      if (err) {
        callback(err)
        return
      }
      transformSvg(String(result), options, state, (err, content) => {
        if (err) {
          callback(err)
          return
        }
        callback(null, content)
      })
    })
  }
}

export default svgrLoader
// So that require() returns the loader itself, as it does upstream.
export { svgrLoader as 'module.exports' }
