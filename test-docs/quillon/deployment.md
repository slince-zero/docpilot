# 部署

## 构建

```bash
quillon build
```

构建产物默认输出到 `.quillon/out`。使用 Node 适配器时，入口文件是 `.quillon/out/server.mjs`：

```bash
node .quillon/out/server.mjs
# 或者
quillon start
```

## 适配器

通过 `build.adapter` 配置或 `--adapter` 参数选择部署目标：

| 适配器 | 适用场景 | 说明 |
|---|---|---|
| `node` | 云服务器、虚拟机 | 默认值 |
| `docker` | 容器部署 | 额外生成 `Dockerfile` 和 `.dockerignore` |
| `edge` | 边缘函数平台 | 不支持 Node.js 内置模块，也不支持 `redis` 缓存驱动 |
| `static` | 纯静态托管 | 构建时预渲染所有页面，不能使用 `action` |

```bash
quillon build --adapter edge
```

在 `edge` 适配器下把 `cache.driver` 设为 `redis` 会构建失败，报错 QL1004。边缘环境请使用 `memory`，或者把缓存交给平台自带的 KV 存储。

## 使用 Docker

```dockerfile
FROM node:24-alpine
WORKDIR /app
COPY .quillon/out ./
ENV QUILLON_PORT=8080
EXPOSE 8080
CMD ["node", "server.mjs"]
```

## 健康检查

生产服务器内置健康检查接口 `GET /_quillon/health`，正常时返回 `{"status":"ok"}`，可以直接配置给负载均衡或 Kubernetes 的存活探针。

## 生产环境检查清单

1. 设置 `QUILLON_LOG_LEVEL=warn`，减少日志量。
2. 多实例部署时，把 `cache.driver` 改为 `redis`。
3. 需要从局域网或容器外访问时，把 `server.host` 设为 `'0.0.0.0'`。
4. 部署前运行 `quillon doctor` 检查配置问题。
