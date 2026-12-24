import { one } from './one.js'

/* Transform the children of `parent`. */
export const all = (helpers, parent) => {
  const nodes = parent.children || []
  const { length } = nodes
  const values = []
  let index = -1

  while (++index < length) {
    const node = nodes[index]
    if (typeof node !== 'string') {
      const result = one(helpers, node, parent)
      values.push(result)
    }
  }

  return values.filter(Boolean)
}
