// 自检：禁词、盘符绝对路径、坏 JSON。
// 用法：node tools/check.mjs           扫整个仓
//       node tools/check.mjs --canary  造一个脏样本，必须被抓到才算过
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
const SELF = path.resolve(fileURLToPath(import.meta.url));

// 禁词只放「凭据名 / 私人名 / 私人路径」。别把日常词放进来，会天天误报。
const BAD = ['沈叙', '小余', '沈白', '主人', 'dsh-home', 'SESSDATA', 'bili_jct', 'sessionid', 'apiKey'];
const ABS = /[A-Za-z]:[\\/](?![\\/])/; // 盘符绝对路径：C:\ D:\（排掉 http:// 这种）
const SKIP = new Set(['data', 'node_modules', '.git', 'history']);

function walk(dir, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(md|json|mjs|js|yml|html|txt)$/i.test(e.name)) out.push(p);
  }
  return out;
}

function scan(dir) {
  const findings = [];
  for (const f of walk(dir, [])) {
    if (path.resolve(f) === SELF) continue; // 检查脚本自己不算
    const text = fs.readFileSync(f, 'utf8');
    const lines = text.split(/\r?\n/);
    lines.forEach((line, i) => {
      const where = path.relative(dir, f) + ':' + (i + 1);
      for (const w of BAD) if (line.includes(w)) findings.push(where + '  禁词 ' + w);
      if (ABS.test(line)) findings.push(where + '  绝对路径');
    });
    if (f.endsWith('.json')) {
      try { JSON.parse(text); } catch (e) { findings.push(path.relative(dir, f) + '  JSON 解析失败'); }
    }
  }
  return findings;
}

if (process.argv.includes('--canary')) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'oss-canary-'));
  fs.writeFileSync(path.join(tmp, 'bad.md'), 'D:\\private\\x\n沈叙\n{"a":1}\n');
  const caught = scan(tmp);
  const clean = scan(ROOT);
  const pass = caught.length > 0 && clean.length === 0;
  console.log('canary 抓到 ' + caught.length + ' 处（至少 1 才算会抓）');
  console.log('正样本 ' + (clean.length === 0 ? '干净' : clean.length + ' 处：' + clean.join(' | ')));
  console.log(pass ? 'CANARY PASS' : 'CANARY FAIL');
  fs.rmSync(tmp, { recursive: true, force: true });
  process.exit(pass ? 0 : 1);
}

const findings = scan(ROOT);
if (findings.length === 0) {
  console.log('扫描干净：禁词 0、绝对路径 0、坏 JSON 0');
  process.exit(0);
}
console.log('发现 ' + findings.length + ' 处：');
for (const f of findings) console.log('  ' + f);
process.exit(1);
