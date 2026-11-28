# 脚本与代码示例

这个文件包含大量代码块，用来测试代码块里的 `#` 不会被误认为标题。

## Shell 脚本

```bash
#!/usr/bin/env bash
# 这一行是注释，不是标题
# Install dependencies
pnpm install

## 两个井号也只是注释
quillon build --adapter docker
```

## Python 脚本

~~~python
# 用波浪线围起来的代码块
def health_check(url: str) -> bool:
    # 调用健康检查接口
    import urllib.request
    return urllib.request.urlopen(f"{url}/_quillon/health").status == 200
~~~

## 带方括号的代码

下面的 `arr[1]` 和代码块里的 `[1]` 都不应该被渲染成引用角标：

```ts
const arr = ['a', 'b'];
console.log(arr[1]); // [1] 这是注释里的方括号
const matrix = [[1], [2]];
```

## 嵌套代码块

用四个反引号包住含三个反引号的示例，这是在 Markdown 里展示代码块写法的常见方式：

````md
```bash
# 这是示例里的注释，不应该被切块器识别为标题
pnpm install
```
````

## 代码块之后

如果这一节的标题路径正确显示为「脚本与代码示例 › 代码块之后」，并且上面没有出现名为「这是示例里的注释…」的章节，说明所有代码块都被正确识别了。
