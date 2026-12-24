import { parse as parsePath } from 'node:path'
import camelCase from 'camelcase'

const VALID_CHAR_REGEX = /[^a-zA-Z0-9 _-]/g

const getComponentName = (filePath) => {
  if (!filePath) return 'SvgComponent'
  const pascalCaseFileName = camelCase(
    parsePath(filePath).name.replace(VALID_CHAR_REGEX, ''),
    {
      pascalCase: true,
    },
  )
  return `Svg${pascalCaseFileName}`
}

export const expandState = (state) => {
  return {
    componentName: state.componentName || getComponentName(state.filePath),
    ...state,
  }
}
