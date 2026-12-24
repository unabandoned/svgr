import { types as t } from '@babel/core'

const removeJSXEmptyExpression = () => ({
  visitor: {
    JSXExpressionContainer(path) {
      if (t.isJSXEmptyExpression(path.get('expression'))) {
        path.remove()
      }
    },
  },
})

export default removeJSXEmptyExpression
