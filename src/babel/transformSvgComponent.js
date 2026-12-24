import { types as t, template as babelTemplate } from '@babel/core'

import { defaultTemplate } from './defaultTemplate.js'
import { getVariables } from './variables.js'

const plugin = (_, opts) => {
  const template = opts.template || defaultTemplate
  const plugins = opts.typescript ? ['jsx', 'typescript'] : ['jsx']
  const tpl = babelTemplate.smart({ plugins, preserveComments: true }).ast
  return {
    visitor: {
      Program(path) {
        const jsx = path.node.body[0].expression
        const variables = getVariables({
          opts,
          jsx,
        })
        const body = template(variables, { options: opts, tpl })
        path.node.body = Array.isArray(body) ? body : [body]
        path.replaceWith(path.node)
      },
    },
  }
}

export default plugin
