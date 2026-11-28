/**
 * 世界观 · Host 半边（2026-11-24 写）
 *
 * 读 worlds\<world>\<dir>\ 下的设定文件（dir 可配，默认「设定」）：
 *   世界观.md
 *   世界观-正常.md
 *
 * 两个工具：
 *   worldview_list  有哪些、各归哪一类、每份有哪些节
 *   worldview_read  读一份，或者只读其中一节（套名 / 题材名）
 *
 * 不注入：设定很重，按需读；别每轮把八套驮在上下文里。
 * 换目录 / 换世界在 config 里改，工具参数只给 world。
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { defineTool } from '@deepseek-ai/dsh-tools';
import z from '@deepseek-ai/schemastery';

export const name = 'worldview';
export const inject = ['tools'];

export const Config = z.object({
  enabled: z.boolean().default(true).description('总开关：关掉后两个工具不注册'),
  worlds: z.string().default('demo').description('允许的世界 id，逗号分'),
  dir: z.string().default('设定').description('设定文件所在的子目录（相对 world 根）'),
  pattern: z.string().default('世界观*.md').description('文件名匹配（* 通配）'),
  maxChars: z.number().default(24000).description('worldview_read 一次最多回多少字'),
});

const ROOT = process.env.DSH_WORLDS_ROOT || path.join(process.env.DSH_HOME || path.join(os.homedir(), '.dsh'), 'worlds');

function dirOf(world, dir) {
  return path.join(ROOT, world, dir);
}

function globToRe(glob) {
  return new RegExp('^' + String(glob).replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
}

function filesOf(world, dir, pattern) {
  const d = dirOf(world, dir);
  let names;
  try { names = fs.readdirSync(d); } catch { return []; }
  const re = globToRe(pattern);
  return names
    .filter((f) => re.test(f))
    .map((f) => path.join(d, f))
    .filter((f) => { try { return fs.statSync(f).isFile(); } catch { return false; } })
    .sort();
}

function categoryOf(file) {
  return /正常|normal/i.test(path.basename(file)) ? 'normal' : 'sex';
}

function sectionsOf(text) {
  const out = [];
  for (const line of text.replace(/\r\n/g, '\n').split('\n')) {
    const m = /^(#{2,3}) (.+)$/.exec(line);
    if (m) out.push(m[2].trim());
  }
  return out;
}

/** 找一节：标题包含 key 就行；从那一行到下一个同级或更高级标题前。
 *  正常类里的题材在围栏里一行一个，没有标题——兜底取那一行 + 它的缩进续行。 */
function sliceSection(text, key) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const k = String(key).toLowerCase();
  let start = -1;
  let level = 0;
  for (let i = 0; i < lines.length; i++) {
    const m = /^(#{2,6}) (.+)$/.exec(lines[i]);
    if (!m) continue;
    if (m[2].toLowerCase().includes(k)) { start = i; level = m[1].length; break; }
  }
  if (start >= 0) {
    let end = lines.length;
    for (let i = start + 1; i < lines.length; i++) {
      const m = /^(#{1,6}) (.+)$/.exec(lines[i]);
      if (m && m[1].length <= level) { end = i; break; }
    }
    return lines.slice(start, end).join('\n').trim();
  }
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].toLowerCase().includes(k)) continue;
    let end = i + 1;
    while (end < lines.length && /^[ \t\u3000]/.test(lines[end]) && lines[end].trim() !== '') end++;
    return lines.slice(i, end).join('\n').trim();
  }
  return null;
}

function resolveFile(world, dir, fileArg) {
  const d = dirOf(world, dir);
  const name = String(fileArg ?? '').trim();
  if (!name || name === 'sex') {
    const f = path.join(d, '世界观.md');
    if (fs.existsSync(f)) return f;
    throw new Error('找不到 sex 类文件（世界观.md）');
  }
  if (name === 'normal' || name === '正常') {
    const f = path.join(d, '世界观-正常.md');
    if (fs.existsSync(f)) return f;
    throw new Error('找不到正常类文件（世界观-正常.md）');
  }
  const exact = path.join(d, name);
  if (fs.existsSync(exact)) return exact;
  const hit = fs.existsSync(d) ? fs.readdirSync(d).find((x) => x.includes(name)) : null;
  if (hit) return path.join(d, hit);
  throw new Error(`找不到世界观文件：${name}。先 worldview_list 看看有哪些`);
}

export function apply(ctx, config = {}) {
  if (config.enabled === false) return;
  const allowed = String(config.worlds ?? 'demo').split(',').map((s) => s.trim()).filter(Boolean);
  const dir = String(config.dir ?? '色情');
  const pattern = String(config.pattern ?? '世界观*.md');
  const maxChars = Math.max(500, Number(config.maxChars ?? 24000));
  const defWorld = allowed[0] || 'demo';
  const pick = (w) => {
    const id = String(w ?? defWorld).trim() || defWorld;
    if (!allowed.includes(id)) throw new Error(`world 只能是 ${allowed.join(' / ')}`);
    return id;
  };

  ctx.tools.register(defineTool({
    name: 'worldview_list',
    description: '列世界观：world 的「色情」目录下有哪些世界观文件、各归哪一类（sex / normal）、每份有哪些节。'
      + '要看设定或挑一套来写，先调这个。',
    parameters: {
      world: { type: 'string', description: `哪个世界，默认 ${defWorld}` },
    },
    output: {
      schema: { type: 'json' },
      render: (_a, v) => [{
        type: 'text',
        text: v.items.length
          ? v.items.map((x) => `【${x.category}】${x.file}（${x.lines} 行）\n  ` + x.sections.join('\n  ')).join('\n\n')
          : `${v.world} 的 ${v.dir} 里没有世界观文件。`,
      }],
    },
    isConcurrencySafe: () => true,
    execute: async (args) => {
      const world = pick(args.world);
      const items = filesOf(world, dir, pattern).map((f) => {
        const text = fs.readFileSync(f, 'utf8');
        return {
          file: path.basename(f),
          category: categoryOf(f),
          lines: text.replace(/\r\n/g, '\n').split('\n').length,
          sections: sectionsOf(text),
        };
      });
      return { world, dir, items };
    },
    presentCall: (a) => ({ card: 'generic', kind: 'read', title: `列世界观 ${String(a.world ?? defWorld)}` }),
  }));

  ctx.tools.register(defineTool({
    name: 'worldview_read',
    description: '读世界观：file 填 sex / normal（或文件名），section 填套名或节标题——只返回那一节；不填就整份返回（超长会截断）。'
      + '例：file=sex section=母猪伪人；file=normal section=武侠。',
    parameters: {
      world: { type: 'string', description: `哪个世界，默认 ${defWorld}` },
      file: { type: 'string', description: 'sex（八套）/ normal（正常类）/ 或文件名' },
      section: { type: 'string', description: '可选：节标题或套名，包含即匹配；不填读整份' },
    },
    output: {
      schema: { type: 'json' },
      render: (_a, v) => [{
        type: 'text',
        text: `【${v.category}】${v.file}${v.section ? ` · ${v.section}` : ''}`
          + `${v.truncated ? `（截断到 ${v.maxChars} 字，共 ${v.total} 字）` : ''}\n\n${v.text}`,
      }],
    },
    isConcurrencySafe: () => true,
    execute: async (args) => {
      const world = pick(args.world);
      const file = resolveFile(world, dir, args.file);
      const text = fs.readFileSync(file, 'utf8');
      if (args.section) {
        const sec = sliceSection(text, args.section);
        if (!sec) throw new Error(`没有这一节：${args.section}。先 worldview_list 看标题`);
        const truncated = sec.length > maxChars;
        return {
          world, file: path.basename(file), category: categoryOf(file),
          section: args.section, text: truncated ? sec.slice(0, maxChars) : sec,
          truncated, maxChars, total: text.length,
        };
      }
      const truncated = text.length > maxChars;
      return {
        world, file: path.basename(file), category: categoryOf(file),
        section: null, text: truncated ? text.slice(0, maxChars) : text,
        truncated, maxChars, total: text.length,
      };
    },
    presentCall: (a) => ({ card: 'generic', kind: 'read', title: `读世界观 ${String(a.file ?? 'sex')}${a.section ? ' · ' + String(a.section) : ''}` }),
  }));

  // 设置页的数据面（2026-11-24）：/worldview/list 列、/worldview/read 读
  const ROUTE = '/worldview';
  ctx.inject(['webServer'], (webCtx) => {
    webCtx.effect(() => webCtx.webServer.register({
      kind: 'prefix',
      path: ROUTE,
      handler: async (req, res) => {
        const send = (status, body) => {
          res.writeHead(status, {
            'content-type': 'application/json; charset=utf-8',
            'cache-control': 'no-store',
          });
          res.end(JSON.stringify(body));
        };
        try {
          if (req.headers['sec-fetch-site'] === 'cross-site') {
            return send(403, { ok: false, error: 'cross-site requests are not allowed' });
          }
          const url = new URL(req.url ?? '/', 'http://localhost');
          const tail = url.pathname.slice(ROUTE.length);
          if (req.method === 'GET' && tail === '/list') {
            const world = pick(url.searchParams.get('world') || defWorld);
            const items = filesOf(world, dir, pattern).map((f) => {
              const text = fs.readFileSync(f, 'utf8');
              return {
                file: path.basename(f),
                category: categoryOf(f),
                lines: text.replace(/\r\n/g, '\n').split('\n').length,
                sections: sectionsOf(text),
              };
            });
            return send(200, { ok: true, world, dir, items });
          }
          if (req.method === 'GET' && tail === '/read') {
            const world = pick(url.searchParams.get('world') || defWorld);
            const file = resolveFile(world, dir, url.searchParams.get('file'));
            const text = fs.readFileSync(file, 'utf8');
            const section = url.searchParams.get('section') || null;
            let body = text;
            if (section) {
              const sec = sliceSection(text, section);
              if (!sec) return send(404, { ok: false, error: '没有这一节：' + section });
              body = sec;
            }
            const truncated = body.length > maxChars;
            return send(200, {
              ok: true,
              file: path.basename(file),
              category: categoryOf(file),
              section,
              text: truncated ? body.slice(0, maxChars) : body,
              truncated,
              total: text.length,
            });
          }
          return send(404, { ok: false, error: 'not found' });
        } catch (error) {
          send(400, { ok: false, error: String(error?.message ?? error) });
        }
      },
    }));
  });
}
