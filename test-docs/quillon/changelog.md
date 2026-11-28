# 更新日志

## 2.1.3（2026-10-20）

- 修复：URL 末尾带斜杠时，`[...slug].tsx` 的 `params.slug` 会多出一个空字符串。
- 修复：Windows 下 `quillon routes` 输出的路径使用了反斜杠。

## 2.1.0（2026-08-05）

- 新增：`ssr.shellTimeout` 选项，控制流式渲染等待页面外壳的时间，默认 1500 毫秒。
- 新增：`quillon doctor` 命令，检查 Node.js 版本、配置文件和端口占用。
- 新增：健康检查接口 `/_quillon/health`。
- 变更：`defineQuery` 的 `retry` 默认值从 3 改为 2。

## 2.0.0（2026-05-12）

这是一个包含破坏性变更的大版本，升级方法见「从 1.x 升级到 2.0」。

- **破坏性**：最低 Node.js 版本从 18 提高到 22.4。
- **破坏性**：默认端口从 3000 改为 4317。
- **破坏性**：默认构建目录从 `dist` 改为 `.quillon/out`。
- **破坏性**：`useData` 改名为 `useLoaderData`。
- **破坏性**：移除 `getServerData`，统一使用 `loader`。
- 新增：`edge` 和 `static` 适配器。
- 新增：配置文件支持 TypeScript（`quillon.config.ts`）。

## 1.8.2（2025-12-01）

1.x 的最后一个版本，之后只修复安全问题，2026 年 12 月 31 日后停止维护。

- 修复：开发服务器的路径穿越漏洞。
