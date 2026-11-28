# 配置

Quillon 的配置文件是项目根目录下的 `quillon.config.ts`，使用 `defineConfig` 可以获得类型提示：

```ts
import { defineConfig } from 'quillon';

export default defineConfig({
  server: { port: 4317 },
  cache: { driver: 'redis', ttl: 600 },
});
```

2.x 仍然支持 `quillon.config.js`，但两个文件同时存在时以 `.ts` 为准。找不到配置文件时会报错 QL1001，详见「常见问题」。

## 服务器选项

| 选项 | 默认值 | 说明 |
|---|---|---|
| `server.port` | `4317` | 开发和生产服务器的端口 |
| `server.host` | `'localhost'` | 设为 `'0.0.0.0'` 可以在局域网访问 |
| `server.https` | `false` | 传入 `{ key, cert }` 启用 HTTPS |

端口的优先级从高到低：命令行参数 `--port`、环境变量 `QUILLON_PORT`、配置文件中的 `server.port`。

## 构建选项

| 选项 | 默认值 | 说明 |
|---|---|---|
| `build.outDir` | `'.quillon/out'` | 构建产物目录 |
| `build.sourcemap` | `false` | 是否生成 source map |
| `build.adapter` | `'node'` | 部署适配器，见「部署」 |

## 渲染选项

| 选项 | 默认值 | 说明 |
|---|---|---|
| `ssr.streaming` | `true` | 是否启用流式渲染 |
| `ssr.timeout` | `10000` | 单个请求的渲染超时时间（毫秒） |
| `ssr.shellTimeout` | `1500` | 流式渲染时等待页面外壳的最长时间（毫秒） |

## 缓存选项

| 选项 | 默认值 | 说明 |
|---|---|---|
| `cache.driver` | `'memory'` | 可选 `'memory'`、`'redis'`、`'none'` |
| `cache.ttl` | `300` | 缓存有效期（秒） |
| `cache.redisUrl` | — | `driver` 为 `'redis'` 时必填 |

`memory` 驱动的缓存保存在进程内，多实例部署时各实例之间不共享。生产环境多实例部署建议使用 `redis`。

## 环境变量

| 变量 | 作用 |
|---|---|
| `QUILLON_PORT` | 覆盖服务器端口 |
| `QUILLON_LOG_LEVEL` | 日志级别：`debug`、`info`（默认）、`warn`、`error` |
| `QUILLON_DISABLE_TELEMETRY` | 设为 `1` 关闭匿名使用统计 |

以 `PUBLIC_` 开头的环境变量会注入到浏览器端代码，其他变量只在服务端可用。
