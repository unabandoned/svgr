import loader from '../src/index.js'

/** Calls the loader the way webpack does and resolves with its output. */
export const run = (source, options = {}, context = {}) =>
  new Promise((resolve, reject) => {
    loader.call(
      {
        resourcePath: '/project/some-icon.svg',
        getOptions: () => ({ runtimeConfig: false, ...options }),
        async: () => (error, code) => (error ? reject(error) : resolve(code)),
        ...context,
      },
      source,
    )
  })

/** The component source, before Babel compiles it for browsers. */
export const component = (source, options, context) =>
  run(source, { babel: false, ...options }, context)
