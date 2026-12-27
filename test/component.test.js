import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { component } from './run.js'

const svg =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path fill="#063855" d="M0 0h10v10H0z"/></svg>'
const open = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"'
const path = '<path fill="#063855" d="M0 0h10v10H0z" />'

const has = async (options, ...parts) => {
  const code = await component(svg, options)
  for (const part of parts) {
    assert.ok(code.includes(part), `${part}\nis not in\n${code}`)
  }
  return code
}

test('default component', async () => {
  assert.equal(
    await component(svg),
    [
      'import * as React from "react";',
      `const SvgSomeIcon = props => ${open} {...props}>${path}</svg>;`,
      'export default SvgSomeIcon;',
    ].join('\n'),
  )
})

test('component name comes from the file name', async () => {
  for (const [file, name] of [
    ['/a/foo_bar-baz.v2.svg', 'SvgFooBarBazv2'],
    ['/a/1a.svg', 'Svg1A'],
    ['/a/été.svg', 'SvgT'],
    ['/a/a b.svg', 'SvgAB'],
  ]) {
    const code = await component(svg, {}, { resourcePath: file })
    assert.match(code, new RegExp(`const ${name} = `))
  }
})

test('expandProps', async () => {
  await has({ expandProps: 'start' }, '<svg {...props} xmlns=')
  await has({ expandProps: false }, `() => ${open}>`)
})

test('ref and memo', async () => {
  await has(
    { ref: true, memo: true },
    'import { forwardRef, memo } from "react";',
    '(props, ref) => <svg',
    'ref={ref}',
    'const ForwardRef = forwardRef(SvgSomeIcon);',
    'const Memo = memo(ForwardRef);',
    'export default Memo;',
  )
})

test('titleProp and descProp', async () => {
  await has(
    { titleProp: true, descProp: true },
    'aria-labelledby={titleId} aria-describedby={descId}',
    '{title ? <title id={titleId}>{title}</title> : null}',
    '{desc ? <desc id={descId}>{desc}</desc> : null}',
  )

  const code = await component(
    '<svg><title>Old</title><path d="M0 0h1"/></svg>',
    { titleProp: true, svgo: false },
  )
  assert.ok(
    code.includes('{title === undefined ? <title id={titleId}>{"Old"}</title>'),
    code,
  )
})

test('negative numbers', async () => {
  const code = await component(
    '<svg viewBox="0 0 9 9"><path x="-1" y="-1.5" style="z-index:-2" d="M0 0h1"/></svg>',
    {
      svgo: false,
      replaceAttrValues: { '0 0 9 9': -4 },
    },
  )
  for (const part of ['x={-1}', 'y={-1.5}', 'zIndex: -2', 'viewBox={-4}']) {
    assert.ok(code.includes(part), `${part}\nis not in\n${code}`)
  }

  assert.match(
    await component(svg, { icon: -3 }),
    /<svg xmlns="[^"]+" viewBox="0 0 10 10" width=\{-3\} height=\{-3\}/,
  )
})

test('dimensions and icon', async () => {
  const sized =
    '<svg width="24" height="24" viewBox="0 0 24 24"><path d="M0 0h1"/></svg>'

  assert.match(await component(sized), /<svg width=\{24\} height=\{24\} \{/)
  assert.match(
    await component(sized, { dimensions: false }),
    /<svg viewBox="0 0 24 24" \{/,
  )
  assert.match(
    await component(sized, { icon: true }),
    /<svg width="1em" height="1em" viewBox="0 0 24 24" \{/,
  )
  assert.match(await component(sized, { icon: 32 }), /width=\{32\}/)
})

test('svgProps and replaceAttrValues', async () => {
  await has(
    {
      svgProps: { role: 'img', focusable: '{props.focusable}' },
      replaceAttrValues: { '#063855': 'currentColor' },
    },
    'role="img" focusable={props.focusable}',
    'fill="currentColor"',
  )
})

test('typescript', async () => {
  await has(
    { typescript: true, ref: true, titleProp: true },
    'import type { SVGProps } from "react";',
    'import { Ref, forwardRef } from "react";',
    'interface SVGRProps {',
    'title?: string;',
    '}: SVGProps<SVGSVGElement> & SVGRProps, ref: Ref<SVGSVGElement>)',
  )
})

test('native', async () => {
  const code = await component(
    '<svg><g><path d="M0 0h1"/></g><filter><feBlend/></filter></svg>',
    { native: true, svgo: false },
  )
  assert.ok(
    code.includes('import Svg, { G, Path } from "react-native-svg";'),
    code,
  )
  assert.ok(code.includes('not supported by react-native-svg: filter'), code)
  assert.ok(code.includes('<G><Path d="M0 0h1" /></G></Svg>'), code)
})

test('jsxRuntime', async () => {
  assert.doesNotMatch(
    await component(svg, { jsxRuntime: 'automatic' }),
    /import/,
  )
  await has({ jsxRuntime: 'classic-preact' }, 'import { h } from "preact";')
  await has(
    { jsxRuntimeImport: { source: 'x', defaultSpecifier: 'X' } },
    'import X from "x";',
  )
  await assert.rejects(component(svg, { jsxRuntime: 'no' }), /Unsupported/)
})

test('exportType and namedExport', async () => {
  await has(
    { exportType: 'named' },
    'export { SvgSomeIcon as ReactComponent };',
  )
  await has(
    { exportType: 'named', namedExport: 'Icon' },
    'export { SvgSomeIcon as Icon };',
  )
})

test('keeps the default export of a loader that ran before', async () => {
  const context = { fs: { readFile: (_, callback) => callback(null, svg) } }

  for (const previous of [
    'export default "a.png"',
    'module.exports = "a.png"',
  ]) {
    const code = await component(previous, {}, context)
    assert.ok(code.includes('export { SvgSomeIcon as ReactComponent };'), code)
    assert.ok(code.includes('export default "a.png";'), code)
    assert.ok(code.includes(path), code)
  }
})

test('template', async () => {
  const template = ({ jsx, props }, { tpl }) =>
    tpl`export const Icon = (${props}) => ${jsx}`

  assert.equal(
    await component(svg, { template }),
    `export const Icon = props => ${open} {...props}>${path}</svg>;`,
  )
})

test('converts attributes, styles, text and namespaces to JSX', async () => {
  const code = await component(
    '<svg><g class="a" data-foo-bar="b" aria-hidden="true" xlink:href="#x" stroke-width="1.5" style="fill:red;stroke-width:2px;--v:1;-ms-x:y"/><text>a &lt; b</text><!-- gone --></svg>',
    { svgo: false },
  )
  assert.ok(
    code.includes(
      '<g className="a" data-foo-bar="b" aria-hidden="true" xlinkHref="#x" strokeWidth={1.5}',
    ),
    code,
  )
  assert.match(
    code,
    /fill: "red",\s+strokeWidth: 2,\s+"--v": 1,\s+msX: "y"\s+\}\}/,
  )
  assert.ok(code.includes('<text>{"a < b"}</text>'), code)
})

test('default SVGO config drops the title and the redundant viewBox', async () => {
  const source =
    '<svg width="9" height="9" viewBox="0 0 9 9"><title>Layer 1</title><path d="M0 0h1"/></svg>'

  assert.doesNotMatch(await component(source), /title|viewBox/)
})

test('svgoConfig written for SVGO 3 works without a warning', async (t) => {
  const warn = t.mock.method(console, 'warn', () => {})
  // What Docusaurus passes.
  const svgoConfig = {
    plugins: [
      {
        name: 'preset-default',
        params: { overrides: { removeTitle: false, removeViewBox: false } },
      },
    ],
  }
  const code = await component(
    '<svg width="9" height="9" viewBox="0 0 9 9"><title>Kept</title><path d="M0 0h1"/></svg>',
    { svgoConfig },
  )

  assert.match(code, /viewBox="0 0 9 9"/)
  assert.match(code, /Kept/)
  assert.equal(warn.mock.callCount(), 0)
})

test('plugins can be named as upstream names them', async () => {
  const plugins = ['@svgr/plugin-svgo', '@svgr/plugin-jsx']

  assert.equal(await component(svg, { plugins }), await component(svg))
  await assert.rejects(
    component(svg, { plugins: ['not-a-plugin'] }),
    /Module "not-a-plugin" missing/,
  )
})

test('finds .svgrrc in a parent directory', async () => {
  const resourcePath = fileURLToPath(
    new URL('./fixtures/config/nested/icon.svg', import.meta.url),
  )

  assert.match(
    await component(svg, { runtimeConfig: true }, { resourcePath }),
    /forwardRef/,
  )
})
