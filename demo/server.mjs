// 最小后端演示：只给 JSON，不起页面。前端 / 美化 / 手机端不在这一版。
// 用法：node demo/server.mjs    然后 curl http://127.0.0.1:47899/state
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const STATE = path.join(HERE, '..', 'data', 'state.json');
const PORT = Number(process.env.DEMO_PORT || 47899);

function load() {
  try { return JSON.parse(fs.readFileSync(STATE, 'utf8')); }
  catch { return { world: 'demo', mood: 'none', notes: [], updatedAt: null }; }
}

const send = (res, code, obj) => {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
};

http.createServer((req, res) => {
  if (req.url === '/health') return send(res, 200, { ok: true });
  if (req.url === '/state') return send(res, 200, load());
  send(res, 404, { error: 'not found', try: ['/health', '/state'] });
}).listen(PORT, '127.0.0.1', () => {
  console.log('demo backend: http://127.0.0.1:' + PORT + '/state');
});
