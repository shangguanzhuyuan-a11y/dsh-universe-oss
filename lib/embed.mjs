// 向量接口：只定义「怎么插」，不实现「用谁」。
//
// 默认导出 null —— 不接任何东西，检索就是纯字面（BM25）。
// 想接的人从这里进来，接完把 embedder 传给 search()，融合逻辑不用改。
//
// 接口只有一条：
//   embed(texts: string[]): Promise<number[][]>
//   返回的向量长度必须一致（维度由自己的模型决定），顺序和输入一一对应。
//
// 两种常见接法（都不强制）：
//   本地模型：Ollama / LM Studio / ONNX / Python 服务，不出网。
//   HTTP API：任何 OpenAI 兼容的 /v1/embeddings。
//
// 隐私原则：默认不发。谁的聊天发给谁，由接的人自己决定；这里不做默认外发。

/**
 * 造一个 embedder。
 * @param {{provider?: 'local'|'http', baseUrl?: string, key?: string, model?: string}} opts
 *   key 只从环境变量读，别写进文件、别提交。
 * @returns {null | {embed: (texts: string[]) => Promise<number[][]>}}
 */
export function makeEmbedder(opts = {}) {
  // 故意返回 null：不给默认实现，避免「偷偷外发」和「偷偷依赖」。
  // 填好 opts 之后，可以在这里换成自己的实现，例如：
  //
  //   const provider = opts.provider;
  //   if (provider === 'http') {
  //     return { async embed(texts) {
  //       const r = await fetch(opts.baseUrl + '/v1/embeddings', { ... });
  //       return (await r.json()).data.map(d => d.embedding);
  //     } };
  //   }
  //   if (provider === 'local') {
  //     return { async embed(texts) { /* 起本地模型，进程内或 HTTP */ } };
  //   }
  //
  // 没实现就是 null，调用方自动退回字面检索。
  void opts;
  return null;
}

/** 余弦相似度；向量维度不一致时返回 0（不抛错，坏了就当没命中）。 */
export function cosine(a, b) {
  if (!a || !b || a.length !== b.length || !a.length) return 0;
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (!na || !nb) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}
