# 未闭合的代码块

下面的代码块缺少结束标记。按照 CommonMark 规范，它会一直延续到文件末尾。

```ts
const config = defineConfig({
  server: { port: 4317 },
});

## 这一行在代码块里，不应该被当成标题

最后一行。
