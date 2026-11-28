# Plugins

Plugins extend Quillon's build pipeline and request handling. A plugin is a plain object created with `definePlugin`.

## Writing a plugin

```ts
import { definePlugin } from 'quillon/plugin';

export default definePlugin({
  name: 'request-timer',
  setup(ctx) {
    ctx.onRequest(async (req, next) => {
      const start = performance.now();
      const res = await next(req);
      res.headers.set('x-response-time', `${(performance.now() - start).toFixed(1)}ms`);
      return res;
    });
  },
});
```

Register plugins in `quillon.config.ts`:

```ts
export default defineConfig({
  plugins: [requestTimer()],
});
```

Plugins run in the order they are listed.

## Hooks

| Hook | When it runs | Can be async |
|---|---|---|
| `onBuildStart` | Before the build begins | Yes |
| `onBuildEnd` | After all files are written | Yes |
| `onRequest` | For every incoming request (middleware style) | Yes |
| `transformHtml` | Before HTML is sent to the browser | No |

`transformHtml` must be synchronous because it runs on the streaming path. Doing async work there throws error QL2001.

## Official plugins

- `@quillon/plugin-i18n` adds locale-prefixed routes such as `/en/about` and `/zh/about`, with translation files in `app/locales`.
- `@quillon/plugin-pwa` generates a web app manifest and a service worker. It is disabled in `quillon dev` by default.
- `@quillon/plugin-sitemap` writes `sitemap.xml` at build time. It requires the `site` option, for example `site: 'https://example.com'`.

## Limits

A single project can register at most 32 plugins. Plugins cannot change `build.adapter` after `onBuildStart` has run.
