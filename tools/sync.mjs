// 把 plugins/ 下的每个包，用 junction 挂成 profile 的 node_modules/@local/<名字>。
// 和 dsh-universe 的 sync.mjs 同源，只改了一处：HOME 用 os.homedir()，不写死用户名。
//
// 用法：node tools/sync.mjs [--profile desktop] [--dry]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > -1 ? process.argv[i + 1] : d; };
const PROFILE = arg('--profile', 'desktop');
const DRY = process.argv.includes('--dry');
const HOME = process.env.USERPROFILE || process.env.HOME || os.homedir();
const HERE = path.dirname(fileURLToPath(import.meta.url));
const PLUGINS = path.join(HERE, '..', 'plugins');
const TARGET = path.join(HOME, '.dsh', 'profiles', PROFILE, 'node_modules', '@local');

if (!fs.existsSync(PLUGINS)) { console.error('找不到 plugins/'); process.exit(1); }
const dirs = fs.readdirSync(PLUGINS).filter((d) => !d.startsWith('_') && fs.existsSync(path.join(PLUGINS, d, 'package.json')));
if (!fs.existsSync(path.dirname(TARGET))) { console.error('找不到 profile：' + TARGET); process.exit(1); }
fs.mkdirSync(TARGET, { recursive: true });

let made = 0, replaced = 0, kept = 0;
for (const d of dirs) {
  const src = path.join(PLUGINS, d);
  const dst = path.join(TARGET, d);
  let st = null;
  try { st = fs.lstatSync(dst); } catch { /* 没有 */ }
  if (st) {
    const isLink = st.isSymbolicLink();
    const same = isLink && path.resolve(fs.realpathSync(dst)) === path.resolve(src);
    if (same) { kept++; continue; }
    if (DRY) { console.log('会替换', dst); replaced++; continue; }
    fs.rmSync(dst, { recursive: true, force: true });
    replaced++;
  }
  if (DRY) { console.log('会挂', dst, '->', src); made++; continue; }
  fs.symlinkSync(src, dst, 'junction');
  made++;
}
console.log(`dsh-universe-oss → ${PROFILE}：新挂 ${made}，替换 ${replaced}，已经是 ${kept}`);
