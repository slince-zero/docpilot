# 路由

Quillon 使用基于文件的路由，`app/routes` 目录下的每个 `.tsx` 文件对应一个页面。

## 路由规则

| 文件 | URL |
|---|---|
| `app/routes/index.tsx` | `/` |
| `app/routes/about.tsx` | `/about` |
| `app/routes/blog/index.tsx` | `/blog` |
| `app/routes/blog/[id].tsx` | `/blog/123`、`/blog/hello` |
| `app/routes/docs/[...slug].tsx` | `/docs/a`、`/docs/a/b/c` |
| `app/routes/(admin)/users.tsx` | `/users` |

### 动态路由

方括号表示动态参数，参数值通过 `params` 获取：

```tsx
// app/routes/blog/[id].tsx
export async function loader({ params }: LoaderArgs) {
  return { post: await db.post.find(params.id) };
}
```

`[...slug].tsx` 是捕获所有路由，`params.slug` 是字符串数组，例如访问 `/docs/a/b` 时为 `['a', 'b']`。

### 路由分组

用圆括号命名的目录（如 `(admin)`）不会出现在 URL 中，适合让一组页面共用布局而不改变路径。

同一目录下不能有两个动态路由文件，比如 `[id].tsx` 和 `[slug].tsx` 会匹配同样的 URL，启动时会报错 QL1005。

## 布局与错误页

- `_layout.tsx`：当前目录及子目录的公共布局，用 `<Outlet />` 渲染子页面。
- `_404.tsx`：当前目录下找不到页面时显示。
- `_error.tsx`：loader 或渲染过程中抛出异常时显示。

以下划线开头的文件不会生成路由。

## 加载数据

页面导出的 `loader` 函数在服务端运行，返回值通过 `useLoaderData()` 在组件中读取：

```tsx
import { useLoaderData } from 'quillon';

export async function loader() {
  const res = await fetch('https://api.example.com/posts');
  return { posts: await res.json() };
}

export default function Posts() {
  const { posts } = useLoaderData<typeof loader>();
  return <PostList posts={posts} />;
}
```

loader 的返回值必须能被 JSON 序列化。返回 `Date`、`Map`、函数等值会报错 QL1003，需要先转成字符串或普通对象。

> 1.x 中这个 Hook 叫 `useData`，2.0 起改名为 `useLoaderData`。

## 处理表单

导出 `action` 函数，处理同一路由的 POST、PUT、DELETE 请求：

```tsx
export async function action({ request }: ActionArgs) {
  const form = await request.formData();
  await db.comment.create({ text: form.get('text') });
  return redirect('/blog');
}
```

## 查看所有路由

```bash
# 打印路由表，排查路由冲突时很有用
quillon routes
```
