import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

import webpack from 'webpack'

const require = createRequire(import.meta.url)
const fixtures = fileURLToPath(new URL('./fixtures', import.meta.url))
const loader = fileURLToPath(new URL('../src/index.js', import.meta.url))

/** Bundles icon.svg and returns the module's exports. */
const bundle = async (options, use = []) => {
  const outputPath = fs.mkdtempSync(path.join(os.tmpdir(), 'svgr-test-'))
  const compiler = webpack({
    mode: 'development',
    devtool: false,
    target: 'node',
    context: fixtures,
    entry: './icon.svg',
    output: {
      path: outputPath,
      filename: 'bundle.cjs',
      library: { type: 'commonjs2' },
    },
    resolve: { alias: { react$: path.join(fixtures, 'react.js') } },
    module: {
      rules: [{ test: /\.svg$/, use: [{ loader, options }, ...use] }],
    },
  })

  try {
    const stats = await new Promise((resolve, reject) => {
      compiler.run((error, result) => (error ? reject(error) : resolve(result)))
    })
    const { errors, warnings } = stats.toJson({
      all: false,
      errors: true,
      warnings: true,
    })
    assert.deepEqual(errors, [])
    assert.deepEqual(warnings, [])
    return require(path.join(outputPath, 'bundle.cjs'))
  } finally {
    await new Promise((resolve) => compiler.close(resolve))
    fs.rmSync(outputPath, { recursive: true, force: true })
  }
}

test('require() returns the loader itself', () => {
  assert.equal(typeof require('../src/index.js'), 'function')
})

test('a bundled SVG renders with the given props', async () => {
  const { default: Icon } = await bundle({})
  const element = Icon({ className: 'big' })

  assert.equal(element.type, 'svg')
  assert.equal(element.props.className, 'big')
  assert.equal(element.props.width, 88)
  assert.equal(element.children[0].type, 'g')
})

test('typescript output compiles, with types and values in one import', async () => {
  const { default: Icon } = await bundle({
    typescript: true,
    ref: true,
    titleProp: true,
  })
  const element = Icon({ ref: 'the ref', title: 'Star', titleId: 'id' })

  assert.equal(element.props.ref, 'the ref')
  assert.equal(element.props['aria-labelledby'], 'id')
  assert.deepEqual(element.children[0].children, ['Star'])
})

test('works after a loader that exports a URL', async () => {
  const result = await bundle({}, [
    { loader: path.join(fixtures, 'url-loader.cjs') },
  ])

  assert.equal(result.default, 'icon.svg')
  assert.equal(result.ReactComponent({}).type, 'svg')
})
