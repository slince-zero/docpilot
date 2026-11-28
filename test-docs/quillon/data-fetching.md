# 客户端数据请求

`loader` 适合加载首屏数据。页面加载后才需要在浏览器里请求的数据（比如搜索、分页、轮询），使用 `defineQuery` 和 `useQuery`。

## 定义查询

```ts
import { defineQuery } from 'quillon/query';

export const userQuery = defineQuery({
  key: (id: string) => ['user', id],
  fetch: (id: string) => fetch(`/api/users/${id}`).then((r) => r.json()),
  staleTime: 60_000,
});
```

| 参数 | 默认值 | 说明 |
|---|---|---|
| `key` | 必填 | 缓存键，相同的键共享同一份数据 |
| `fetch` | 必填 | 实际发起请求的函数 |
| `staleTime` | `30000` | 数据保持新鲜的时间（毫秒），过期后再次使用时会在后台重新请求 |
| `retry` | `2` | 失败后的重试次数 |
| `retryDelay` | `500` | 首次重试前的等待时间（毫秒），之后每次翻倍 |

## 在组件中使用

```tsx
const { data, error, isLoading, refetch } = useQuery(userQuery, userId);
```

50 毫秒内对同一个 key 发起的多次请求会被合并成一次。

## 让缓存失效

修改数据之后，调用 `invalidate` 让相关查询重新请求：

```ts
import { invalidate } from 'quillon/query';

await updateUser(id, payload);
invalidate(['user', id]); // 只让这个用户的查询失效
invalidate(['user']); // 让所有以 'user' 开头的查询失效
```

## 和服务端缓存的区别

`useQuery` 的缓存保存在浏览器内存中，刷新页面就会清空。服务端的 `cache` 配置（见「配置 › 缓存选项」）缓存的是 loader 的结果，两者互不影响。
