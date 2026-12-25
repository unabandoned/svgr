import { root } from './handlers.js'
import { helpers } from './helpers.js'

const toBabelAST = (tree) => root(helpers, tree)

export default toBabelAST
