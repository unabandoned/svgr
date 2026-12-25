# @svgr/webpack

> **This is the `unabandoned` fork.** Upstream `@svgr/webpack` has not released since 8.1.0
> (August 2023). This fork is published as
> [`@unabandoned/svgr-webpack`](https://www.npmjs.com/package/@unabandoned/svgr-webpack) with its
> dependencies kept current. To switch without touching your webpack config, alias it:
>
> ```bash
> npm install @svgr/webpack@npm:@unabandoned/svgr-webpack
> ```
>
> What changed since 8.1.0:
>
> - It needs webpack 5 and Node 22.18 or later (24.11 or later on the 24 line).
> - The `@svgr/*` packages behind the loader now live in this one. `@svgr/plugin-svgo` and
>   `@svgr/plugin-jsx` still work by name in a `plugins` option. The CLI, the Rollup plugin and
>   the Prettier plugin are not part of this fork.
> - It runs SVGO 4. The default output is the same, but a `svgoConfig` of your own now keeps the
>   `<title>` and `viewBox` unless it adds the `removeTitle` and `removeViewBox` plugins.
> - It runs Babel 8, which compiles for your Browserslist targets, or for Browserslist's
>   `defaults` when you have none, instead of for ES5.
> - Some component names differ in case, such as `SvgIds` instead of `SvgIDs` for `IDs.svg`. Only
>   React DevTools shows them.
>
> Report problems with the fork [here](https://github.com/unabandoned/svgr/issues), not upstream.

Webpack loader for SVGR.

```
npm install @svgr/webpack@npm:@unabandoned/svgr-webpack --save-dev
```

## Usage

In your `webpack.config.js`:

```js
{
  test: /\.svg$/,
  use: ['@svgr/webpack'],
}
```

In your code:

```js
import Star from './star.svg'

const App = () => (
  <div>
    <Star />
  </div>
)
```

### Passing options

```js
{
  test: /\.svg$/,
  use: [
    {
      loader: '@svgr/webpack',
      options: {
        native: true,
      },
    },
  ],
}
```

### Using with `url-loader` or `file-loader`

It is possible to use it with [`url-loader`](https://github.com/webpack-contrib/url-loader) or [`file-loader`](https://github.com/webpack-contrib/file-loader).

In your `webpack.config.js`:

```js
{
  test: /\.svg$/,
  use: ['@svgr/webpack', 'url-loader'],
}
```

In your code:

```js
import starUrl, { ReactComponent as Star } from './star.svg'

const App = () => (
  <div>
    <img src={starUrl} alt="star" />
    <Star />
  </div>
)
```

The named export defaults to `ReactComponent`, but can be customized with the `namedExport` option.

Please note that by default, `@svgr/webpack` will try to export the React Component via default export if there is no other loader handling svg files with default export. When there is already any other loader using default export for svg files, `@svgr/webpack` will always export the React component via named export.

If you prefer named export in any case, you may set the `exportType` option to `named`.

### Use your own Babel configuration

By default, `@svgr/webpack` includes a `babel-loader` with [an optimized configuration](./src/index.js). In some case you may want to apply a custom one (if you are using Preact for an example). You can turn off Babel transformation by specifying `babel: false` in options.

```js
// Example using preact
{
  test: /\.svg$/,
  use: [
    {
      loader: 'babel-loader',
      options: {
        presets: ['preact', 'env'],
      },
    },
    {
      loader: '@svgr/webpack',
      options: { babel: false },
    }
  ],
}
```

### Handle SVG in CSS, Sass or Less

It is possible to detect the module that requires your SVG using [`Rule.issuer`](https://webpack.js.org/configuration/module/#ruleissuer) in Webpack 5. Using it you can specify two different configurations for JavaScript and the rest of your files.

```js
;[
  {
    test: /\.svg(\?v=\d+\.\d+\.\d+)?$/,
    issuer: /\.[jt]sx?$/,
    use: ['babel-loader', '@svgr/webpack', 'url-loader'],
  },
  {
    test: /\.svg(\?v=\d+\.\d+\.\d+)?$/,
    loader: 'url-loader',
  },
]
```

_[Rule.issuer](https://v4.webpack.js.org/configuration/module/#ruleissuer) in Webpack 4 has additional conditions which are not available in Webpack 5._

## License

MIT
