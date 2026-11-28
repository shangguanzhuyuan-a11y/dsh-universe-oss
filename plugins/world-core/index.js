/**
 * 世界内核 · Host 半边（2026-11-25 第一版：人设注入）
 *
 * 只做一件事：按会话所在的世界，把 `<worlds>\<id>\persona.md` 喂进系统提示词的
 * `deployment:persona-prefix` 那一格——就是 dsh-world 原来占的那个位置。
 *
 * 为什么是那一格：DSH 的 `agent-instructions` 只读工作目录下的 AGENTS.md（规矩），
 * 人设（她是谁、性格、怎么说话）从来没人读。这一格在 first-party 引导之前，
 * 位置和 dsh-world 一致，所以换过去以后提示词顺序不变。
 *
 * 认世界：会话 cwd 在 `worlds\<id>\...` 下面就算那个世界；认不出就不注册，
 * 宁可这一格是空的（交给预设自己那份），也不把别人的话塞进来。
 *
 * 读文件：按 mtime 缓存。文件改了下一轮就跟上，没改就一直用缓存那份，
 * 免得每步都读盘。文件删了保留最后一次的文字，不把这一格瞬间抽空。
 */
import fs from 'node:fs'
import path from 'node:path'

export const name = 'world-core'
export const inject = ['systemPrompt']

// 零依赖：不引 schemastery，配置在 DEFAULTS 里兜底。
// enabled      总开关：关掉后这一格不注册，回到预设自己那份
// maxChars     人设最多注入多少字，超了截断
// worlds       允许的世界 id，逗号分
// personaFile  人设文件名，相对 worlds\<id>\

const SLOT = 'deployment:persona-prefix'

function slash(value) {
  return String(value ?? '').replace(/\\/g, '/').toLowerCase()
}

/** 会话属于哪个世界；不在 worlds 下面返回空串。 */
function worldOfSession(session, dshHome) {
  const cwd = slash(session?.header?.cwd)
  if (!cwd) return ''
  const root = slash(path.join(dshHome, 'worlds')).replace(/\/+$/, '')
  if (!cwd.startsWith(`${root}/`)) return ''
  return cwd.slice(root.length + 1).split('/')[0] ?? ''
}

function dshHomeOf(config) {
  return config.dshHome || process.env.DSH_HOME || path.join(process.env.USERPROFILE || '', '.dsh')
}

/**
 * 读一份人设，按 mtime 缓存。
 * 第一次读不到就返回空串；读到过以后再读不到（文件被删/被移）保留上次那份。
 */
function createPersonaReader(dshHome, config) {
  const allowed = new Set(String(config.worlds).split(',').map(w => w.trim()).filter(Boolean))
  const cache = new Map()
  return (world) => {
    if (!world || !allowed.has(world)) return ''
    const rel = config.personaMap?.[world]
    const file = rel
      ? (path.isAbsolute(rel) ? rel : path.join(dshHome, 'worlds', rel))
      : path.join(dshHome, 'worlds', world, config.personaFile)
    const entry = cache.get(world)
    let stat
    try {
      stat = fs.statSync(file)
    } catch {
      return entry?.text ?? ''
    }
    if (entry && entry.mtimeMs === stat.mtimeMs) return entry.text
    try {
      const text = fs.readFileSync(file, 'utf8').trim().slice(0, config.maxChars)
      if (!text) return entry?.text ?? ''
      cache.set(world, { mtimeMs: stat.mtimeMs, text })
      return text
    } catch {
      return entry?.text ?? ''
    }
  }
}

const DEFAULTS = {
  enabled: true,
  maxChars: 4000,
  // 默认不注入任何世界：要注入就把世界 id 填进来（逗号分）。
  worlds: '',
  personaFile: 'persona.md',
  personaMap: {}, // 世界 → 人设文件（绝对路径或相对 worlds）
  // 「身体·此刻」那一行（2026-11-26 加）：身体引擎每次 /api/state 写一份，
  // 这里按世界找，找到就接在人设后面。没有文件就什么都不加，不影响人设。
  // 文件名是连字符（身体-此刻.md），别写成中点。
  bodyFiles: 'room/身体-此刻.md,身体-此刻.md',
  bodyMaxChars: 800,
  bodyMap: {}, // 世界 → 绝对路径或相对 worlds 的路径，个别世界要在别处取时用
  // 「纲」那一行（2026-11-27 加）：语义压缩件，几行、变得少，跟人设一起留在缓存前缀里。
  // 没有这份文件就什么都不加——空着不影响任何人设和身体那行。
  memoryFiles: 'memory/纲.md',
  memoryMaxChars: 1200,
  memoryMap: {}, // 世界 → 绝对路径或相对 worlds 的路径，个别世界要在别处取时用
}

/**
 * 读「额外那一份」文件，按 mtime 缓存。身体（身体·此刻）和纲（memory\纲.md）共用这一套。
 * 找的顺序：mapKey 里指定的那一份 → filesKey 里每个相对路径（相对 worlds\<id>\）。
 * 都找不到返回空串，那一格就只剩人设。
 */
function createExtraReader(dshHome, config, { mapKey, filesKey, maxCharsKey }) {
  const cache = new Map()
  const readOne = (file) => {
    const entry = cache.get(file)
    let stat
    try {
      stat = fs.statSync(file)
    } catch {
      return '' // 没这个文件就当没有，不拿旧的顶
    }
    if (entry && entry.mtimeMs === stat.mtimeMs) return entry.text
    try {
      const text = fs.readFileSync(file, 'utf8').trim().slice(0, config[maxCharsKey])
      cache.set(file, { mtimeMs: stat.mtimeMs, text })
      return text
    } catch {
      return entry?.text ?? ''
    }
  }
  return (world) => {
    if (!world) return ''
    const files = []
    const mapped = config[mapKey]?.[world]
    if (mapped) files.push(path.isAbsolute(mapped) ? mapped : path.join(dshHome, 'worlds', mapped))
    for (const rel of String(config[filesKey]).split(',').map((s) => s.trim()).filter(Boolean)) {
      files.push(path.isAbsolute(rel) ? rel : path.join(dshHome, 'worlds', world, rel))
    }
    for (const file of files) {
      const text = readOne(file)
      if (text) return text
    }
    return ''
  }
}

export function apply(ctx, raw = {}) {
  const config = { ...DEFAULTS, ...raw }
  if (!config.enabled) return
  const dshHome = dshHomeOf(config)
  const readPersona = createPersonaReader(dshHome, config)
  const readBody = createExtraReader(dshHome, config, { mapKey: 'bodyMap', filesKey: 'bodyFiles', maxCharsKey: 'bodyMaxChars' })
  const readMemory = createExtraReader(dshHome, config, { mapKey: 'memoryMap', filesKey: 'memoryFiles', maxCharsKey: 'memoryMaxChars' })
  const attached = new WeakSet()
  const log = (...args) => {
    try {
      ctx.logger?.debug?.('world-core:', ...args)
    } catch {
      /* 日志不重要 */
    }
  }

  const attach = (agent) => {
    if (!agent || attached.has(agent)) return
    const world = worldOfSession(agent.session, dshHome)
    const persona = readPersona(world)
    if (!persona) {
      log(`world "${world}" 没有人设，这一格留给预设`)
      return
    }
    const body = readBody(world)
    const memory = readMemory(world)
    // 顺序：人设 → 纲 → 身体·此刻。纲是「一直带着的」，身体是「这会儿的」，越往后越容易变。
    const join = (p, m, b) => [p, m, b].filter(Boolean).join('\n\n')
    const text = join(persona, memory, body)
    attached.add(agent)
    const prompt = agent.ctx?.systemPrompt ?? ctx.systemPrompt
    try {
      prompt.section({
        name: SLOT,
        order: prompt.getSectionOrder?.('DEPLOYMENT_PERSONA_PREFIX') ?? 0,
        complete: true,
        interpolate: false,
        text: () => join(readPersona(world) || persona, readMemory(world), readBody(world)),
      })
      log(`world "${world}" 的人设已挂上（${persona.length} 字${memory ? `，带纲 ${memory.length} 字` : '，没有纲'}${body ? `，带身体 ${body.length} 字` : '，没有身体那一行'}）`)
    } catch (error) {
      log(`world "${world}" 人设挂不上：${error?.message ?? error}`)
    }
  }

  if (typeof ctx.on === 'function') {
    ctx.on('agent/created', ({ agent }) => attach(agent))
    ctx.on('agent/pre-step', ({ agent }, next) => {
      attach(agent)
      return next()
    }, { prepend: true })
  }
}
