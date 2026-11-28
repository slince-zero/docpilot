---
title: 术语表
tags: [glossary, quillon]
updated: 2026-11-01
---

# 术语表

这个文件开头有 YAML Front Matter，用来测试入库时是否会把元数据当成正文。

- **loader**：在服务端运行、为页面加载数据的函数，返回值必须能被 JSON 序列化。
- **外壳（shell）**：页面中不依赖异步数据的部分，流式渲染时最先发送给浏览器。
- **适配器（adapter）**：决定构建产物运行在哪种平台上，可选 `node`、`docker`、`edge`、`static`。
- **水合（hydration）**：浏览器接管服务端渲染出的 HTML，让页面变得可交互的过程。
