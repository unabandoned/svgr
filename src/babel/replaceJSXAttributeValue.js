import { types as t, template } from '@babel/core'

const addJSXAttribute = (api, opts) => {
  const getAttributeValue = (value, literal) => {
    if (typeof value === 'string' && literal) {
      return t.jsxExpressionContainer(template.ast(value).expression)
    }

    if (typeof value === 'string') {
      return t.stringLiteral(value)
    }

    if (typeof value === 'boolean') {
      return t.jsxExpressionContainer(t.booleanLiteral(value))
    }

    if (typeof value === 'number') {
      return t.jsxExpressionContainer(t.numericLiteral(value))
    }

    return null
  }

  return {
    visitor: {
      JSXAttribute(path) {
        const valuePath = path.get('value')
        if (!valuePath.isStringLiteral()) return

        opts.values.forEach(({ value, newValue, literal }) => {
          if (!valuePath.isStringLiteral({ value })) return
          const attributeValue = getAttributeValue(newValue, literal)
          if (attributeValue) {
            valuePath.replaceWith(attributeValue)
          }
        })
      },
    },
  }
}

export default addJSXAttribute
