# 向量接口（只留插口，不接默认实现）

检索默认是字面的（BM25）。想加语义，从这里插进去；**默认不发任何文本到外部**。

## 接口

`lib/embed.mjs`：

```js
makeEmbedder(opts) -> null | { embed(texts: string[]): Promise<number[][]> }
```

- `embed` 的返回顺序必须和输入一一对应，维度一致。
- 返回 `null` 时，`lib/search.mjs` 自动退回纯字面，不报错。

融合：有向量时 `score = 0.4 × 字面 + 0.6 × 余弦`（在 `lib/search.mjs` 里，改权重就改这一行）。

## 两种接法

**本地模型（推荐，不出网）**

```js
// lib/embed.mjs 里把 makeEmbedder 换成：
return {
  async embed(texts) {
    const base = opts.baseUrl || 'http://127.0.0.1:11434'; // Ollama
    const r = await fetch(base + '/v1/embeddings', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ model: opts.model || 'nomic-embed-text', input: texts }),
    });
    const j = await r.json();
    return j.data.map((d) => d.embedding);
  },
};
```

**HTTP API**：同一个形状，换成自己的地址和 key。key 只走环境变量，不进仓。

## 接的时候别忘

1. **批量**：`search()` 会把整库文本一次传给 `embed`，实现里要分批（比如 32 条一批）并缓存；同一段文本别重复算。
2. **维度**：换模型 = 全库重算，别混用两种维度。
3. **隐私**：默认 `null`；要外发得在 README 里写明「会发到哪个服务」，让人自己选。
4. **测**：用 stub embedder 验证融合逻辑（返回固定向量、断言顺序），别靠肉眼。

```js
const stub = { async embed(texts) { return texts.map(t => [t.length % 7, 1, 0]); } };
const hits = await search(docs, '名字', { embedder: stub });
// 断言：结果顺序由融合分决定，不是纯字面
```
