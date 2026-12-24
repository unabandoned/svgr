import { types as t } from '@babel/core'

const elements = ['svg', 'Svg']

const getValue = (raw) => {
  if (raw === undefined) return t.stringLiteral('1em')
  switch (typeof raw) {
    case 'number':
      return t.jsxExpressionContainer(t.numericLiteral(raw))
    case 'string':
      return t.stringLiteral(raw)
    default:
      return t.stringLiteral('1em')
  }
}

const plugin = (_, opts) => ({
  visitor: {
    JSXOpeningElement(path) {
      if (
        !elements.some((element) =>
          path.get('name').isJSXIdentifier({ name: element }),
        )
      )
        return

      const values = {
        width: getValue(opts.width),
        height: getValue(opts.height),
      }
      const requiredAttributes = Object.keys(values)

      path.get('attributes').forEach((attributePath) => {
        if (!attributePath.isJSXAttribute()) return
        const namePath = attributePath.get('name')
        if (!namePath.isJSXIdentifier()) return
        const index = requiredAttributes.indexOf(namePath.node.name)

        if (index === -1) return

        const valuePath = attributePath.get('value')
        valuePath.replaceWith(values[namePath.node.name])
        requiredAttributes.splice(index, 1)
      })

      path.pushContainer(
        'attributes',
        requiredAttributes.map((attr) =>
          t.jsxAttribute(t.jsxIdentifier(attr), values[attr]),
        ),
      )
    },
  },
})

export default plugin
