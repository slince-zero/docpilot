# 浏览器与平台支持

## 浏览器支持

| 浏览器 | 最低版本 | 备注 |
|---|---|---|
| Chrome | 111 | |
| Edge | 111 | |
| Firefox | 128 | |
| Safari | 16.4 | iOS Safari 同样要求 16.4 |
| Internet Explorer | 不支持 | |

## 服务端运行环境

1. Node.js 22.4 及以上（推荐 24 LTS）
2. Bun 1.2 及以上，实验性支持
   - 不支持 `docker` 适配器生成的镜像
   - `quillon doctor` 会给出警告
3. Deno：暂不支持

## 发布前检查

- [x] 在 Chrome、Safari、Firefox 上测试主要页面
- [x] 运行 `quillon doctor`
- [ ] 检查 `sitemap.xml` 是否生成
- [ ] 确认 `QUILLON_LOG_LEVEL` 已设为 `warn`

## 嵌套列表

- 第一层
  - 第二层
    - 第三层，里面有 `行内代码` 和 **加粗**
- 回到第一层
