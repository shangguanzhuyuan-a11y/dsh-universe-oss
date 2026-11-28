// 检索：BM25 打底，有 embedder 时和余弦融合；没有就纯字面。
//
// 用法（库）：
//   import { search } from './search.mjs';
//   const hits = await search(docs, '词', { n: 8, embedder });
//
// 文档形状：{ id, at, text, importance?, validFrom?, validTo?, supersedes? }
import { cosine } from './embed.mjs';

const STOP = new Set(['一个', '什么', '就是', '这个', '那个', '不是', '没有', '还是', '已经', '可以', '因为', '所以',
  '现在', '时候', '东西', '一下', '这样', '那样', '如果', '然后', '但是', '我们', '你们', '他们', '自己', '知道',
  '觉得', '有点', '一直', '真的', '其实', '完了', '一次', '一起', '一样', '地方', '不能', '这是', '那是', '一点',
  '怎么', '这么', '那么', '以后', '之前', '之后', '起来', '出来', '下去', '过来', '回来', '里面', '外面']);

export function grams(text) {
  const out = new Set();
  for (const run of String(text).toLowerCase().match(/[\u4e00-\u9fa5]+/g) || []) {
    for (let i = 0; i + 1 < run.length; i += 1) {
      const g = run.slice(i, i + 2);
      if (!STOP.has(g)) out.add(g);
    }
  }
  for (const w of String(text).toLowerCase().match(/[a-z][a-z0-9_.-]{2,}|[0-9]{2,}/g) || []) out.add(w);
  return out;
}

/** 一份文档当前是否有效：validTo 为空才算有效。 */
export const isValid = (d, now = Date.now()) => !d.validTo || Date.parse(d.validTo) > now;

function lexicalScores(docs, query) {
  const q = grams(query);
  if (!q.size) return new Map();
  const postings = new Map();
  docs.forEach((d, i) => {
    for (const g of grams(d.text)) {
      if (!postings.has(g)) postings.set(g, []);
      postings.get(g).push(i);
    }
  });
  const N = docs.length;
  const avg = docs.reduce((s, d) => s + grams(d.text).size, 0) / Math.max(1, N);
  const k1 = 1.2, b = 0.75;
  const scores = new Map();
  for (const g of q) {
    const list = postings.get(g);
    if (!list || !list.length) continue;
    const idf = Math.log(1 + (N - list.length + 0.5) / (list.length + 0.5));
    for (const i of list) {
      const dl = grams(docs[i].text).size;
      const w = idf * (1 + k1) / (1 + k1 * (1 - b + b * dl / Math.max(1, avg)));
      scores.set(i, (scores.get(i) || 0) + w);
    }
  }
  return scores;
}

const norm = (m) => {
  const max = Math.max(1e-9, ...m.values());
  const out = new Map();
  for (const [k, v] of m) out.set(k, v / max);
  return out;
};

/**
 * @param {Array} docs
 * @param {string} query
 * @param {{n?: number, embedder?: null | {embed: (t: string[]) => Promise<number[][]>}, includeInvalid?: boolean}} opts
 */
export async function search(docs, query, opts = {}) {
  const n = opts.n || 8;
  const embedder = opts.embedder || null;
  const now = Date.now();
  const usable = docs.filter((d) => opts.includeInvalid || isValid(d, now));
  const lex = norm(lexicalScores(usable, query));

  let vec = null;
  if (embedder) {
    const [qv] = await embedder.embed([query]);
    const dvs = await embedder.embed(usable.map((d) => d.text));
    vec = new Map();
    usable.forEach((d, i) => vec.set(i, Math.max(0, cosine(qv, dvs[i]))));
  }

  const blended = usable.map((d, i) => {
    const l = lex.get(i) || 0;
    const v = vec ? (vec.get(i) || 0) : 0;
    // 有向量：字面 0.4 + 语义 0.6；没向量：纯字面。
    const score = vec ? l * 0.4 + v * 0.6 : l;
    return { ...d, score: Math.round(score * 1000) / 1000 };
  });
  return blended.sort((a, b) => b.score - a.score).slice(0, n);
}
