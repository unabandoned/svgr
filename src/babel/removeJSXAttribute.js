import { types as t } from '@babel/core'

const removeJSXAttribute = (_, opts) => ({
  visitor: {
    JSXOpeningElement(path) {
      if (!t.isJSXIdentifier(path.node.name)) return
      if (!opts.elements.includes(path.node.name.name)) return
      path.get('attributes').forEach((attribute) => {
        if (
          t.isJSXAttribute(attribute.node) &&
          t.isJSXIdentifier(attribute.node.name) &&
          opts.attributes.includes(attribute.node.name.name)
        ) {
          attribute.remove()
        }
      })
    },
  },
})

export default removeJSXAttribute
