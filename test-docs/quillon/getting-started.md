# 快速开始

> Quillon 是为测试 DocPilot 虚构的 TypeScript 全栈框架，文档中的 API、版本号和错误码都不真实存在。

## 环境要求

- Node.js 22.4 或更高版本（Quillon 1.x 只需要 Node.js 18）
- 包管理器：npm、pnpm 或 bun，不支持 Yarn 1.x

## 创建项目

```bash
# 使用 npm
npm create quillon@latest my-app

# 使用 pnpm
pnpm create quillon my-app
```

创建时会询问是否启用 Tailwind CSS 和 ESLint，默认都启用。加上 `--yes` 可以跳过所有询问，直接使用默认选项。

## 目录结构

```
my-app/
├── app/
│   ├── routes/        # 页面路由
│   ├── components/
│   └── root.tsx       # 应用根组件
├── public/            # 静态资源，原样复制到输出目录
└── quillon.config.ts
```

## 启动开发服务器

```bash
cd my-app
npm run dev   # 等同于 quillon dev
```

开发服务器默认运行在 http://localhost:4317。修改代码后页面会热更新；修改 `quillon.config.ts` 则会自动重启服务器。

## 常用命令

| 命令 | 作用 |
|---|---|
| `quillon dev` | 启动开发服务器 |
| `quillon build` | 构建生产版本 |
| `quillon start` | 运行构建产物 |
| `quillon routes` | 打印所有路由及对应的文件 |
| `quillon doctor` | 检查环境和配置问题 |
