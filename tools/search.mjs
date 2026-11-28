// 检索 CLI：读 examples/memory.jsonl，BM25 打底；--embed 时尝试用接口融合。
//
// 用法：
//   node tools/search.mjs 收拾桌子
//   node tools/search.mjs 阿里 --n 5
//   node tools/search.mjs 名字 --embed        # 需要有 embedder，否则退回字面并提示
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { search } from '../lib/search.mjs';
import { makeEmbedder } from '../lib/embed.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(HERE, '..', 'examples', 'memory.jsonl');

const args = process.argv.slice(2);
const flag = (n) => args.includes(`--${n}`);
const num = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? Number(args[i + 1]) : d; };
const query = args[0] && !args[0].startsWith('--') ? args[0] : '';

if (!query) { console.error('用法：node tools\\search.mjs <词> [--n 5] [--embed]'); process.exit(1); }

const docs = fs.readFileSync(DATA, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));

let embedder = null;
if (flag('embed')) {
  embedder = makeEmbedder({ provider: 'http', baseUrl: process.env.EMBED_BASE_URL });
  if (!embedder) {
    console.log('（--embed 已给，但没接 embedder：接口在 lib/embed.mjs 的 makeEmbedder()，接好再跑；这次按字面检索）');
  }
}

const hits = await search(docs, query, { n: num('n', 5), embedder });
console.log(`检索「${query}」：${hits.length} 条${embedder ? '（字面 + 向量）' : '（纯字面）'}`);
for (const h of hits) {
  const valid = h.validTo ? '（已作废 ' + String(h.validTo).slice(0, 10) + '）' : '';
  console.log(`  ${h.id} ${String(h.at).slice(0, 10)} ${h.score}｜${h.text}${valid}`);
}
