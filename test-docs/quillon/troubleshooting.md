# 常见问题

## 错误码

### QL1001：找不到配置文件

项目根目录下既没有 `quillon.config.ts`，也没有 `quillon.config.js`。确认命令是在项目根目录执行的，或者用 `--config` 参数指定配置文件路径。

### QL1002：端口被占用

默认端口 4317 已被其他程序占用。可以用 `quillon dev --port 4400` 换一个端口，或者在 macOS / Linux 上用下面的命令找出占用端口的进程：

```bash
lsof -i :4317
```

### QL1003：loader 返回了无法序列化的值

loader 的返回值会被转成 JSON 发送给浏览器，`Date`、`Map`、`Set`、`BigInt`、函数和类实例都不能直接返回。

```ts
// ❌ 报错 QL1003
return { createdAt: new Date() };

// ✅ 转成字符串
return { createdAt: new Date().toISOString() };
```

### QL1004：适配器不支持当前缓存驱动

`edge` 适配器不能使用 `redis` 缓存驱动。把 `cache.driver` 改成 `memory` 或 `none`，或者换用 `node`、`docker` 适配器。

### QL1005：路由冲突

两个路由文件匹配了同一个 URL，最常见的是同一目录下同时存在 `[id].tsx` 和 `[slug].tsx`。运行 `quillon routes` 可以查看冲突的文件。

## 其他问题

### 热更新不生效

先确认文件在 `app/` 目录下，`public/` 里的文件修改后需要手动刷新页面。如果项目放在 Docker 卷或网络磁盘上，可能收不到文件变更事件，可以设置环境变量 `QUILLON_POLLING=1` 改用轮询监听。

### 构建后样式丢失

检查 `public/` 下的 CSS 是否用绝对路径引用，比如 `/styles.css`。相对路径在嵌套路由下会解析错误。
