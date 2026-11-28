# 从 1.x 升级到 2.0

## 自动迁移

大部分改动可以用官方迁移工具自动完成：

```bash
npx @quillon/codemod v2
```

它会重命名 `useData`，把 `getServerData` 改写成 `loader`，并更新配置文件。运行前请先提交代码，方便查看改动。

## 需要手动处理的改动

### 升级 Node.js

2.0 要求 Node.js 22.4 或更高版本，1.x 支持的 Node.js 18 和 20 都不能再用。

### 端口变化

| 版本 | 默认端口 |
|---|---|
| 1.x | 3000 |
| 2.x | 4317 |

如果反向代理、防火墙或 Docker 配置里写死了 3000 端口，要同步修改；也可以在配置中显式指定 `server.port: 3000`，保留原来的端口。

### 构建目录变化

1.x 的构建产物在 `dist`，2.x 改为 `.quillon/out`。部署脚本和 CI 配置里引用了 `dist` 的地方都要改。

### 数据加载

1.x 的写法：

```tsx
export async function getServerData() {
  return { posts: await getPosts() };
}

export default function Page() {
  const { posts } = useData();
}
```

2.x 的写法：

```tsx
export async function loader() {
  return { posts: await getPosts() };
}

export default function Page() {
  const { posts } = useLoaderData<typeof loader>();
}
```

## 1.x 的维护计划

1.8.2 是 1.x 的最后一个版本，2026 年 12 月 31 日之后不再发布安全更新。
