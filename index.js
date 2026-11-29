/**
 * Tips bag — Host half.
 *
 * Stores prompts as a plain JSON file. The folder is chosen on first run in
 * the panel, so the same package works for any user. An explicit `dataFile`
 * in the plugin config still wins, for automation.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, isAbsolute, join, resolve } from 'node:path'

const DEFAULT_DIR = join(homedir(), 'DSH', 'tips-bag')
const DEFAULT_DATA_FILE = join(DEFAULT_DIR, 'notebook.json')
const SETTINGS_FILE = process.env.DSH_TIPS_BAG_SETTINGS || join(homedir(), '.dsh-tips-bag', 'settings.json')
const MAX_BODY_BYTES = 2 * 1024 * 1024
const MAX_PROMPTS = 1000
const MAX_NAME = 200
const MAX_TEXT = 500000

export const inject = ['webServer']

export function apply(ctx, config) {
  const configFile = typeof config?.dataFile === 'string' ? config.dataFile.trim() : ''

  let writeQueue = Promise.resolve()

  function nowIso() {
    return new Date().toISOString()
  }

  function newId() {
    return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
  }

  function isoOr(value, fallback) {
    if (typeof value === 'string') {
      const time = Date.parse(value)
      if (Number.isFinite(time)) return new Date(time).toISOString()
    }
    return fallback
  }

  function readSettings() {
    try {
      if (!existsSync(SETTINGS_FILE)) return {}
      const parsed = JSON.parse(readFileSync(SETTINGS_FILE, 'utf8'))
      return parsed && typeof parsed === 'object' ? parsed : {}
    } catch {
      return {}
    }
  }

  function saveSettings(next) {
    mkdirSync(dirname(SETTINGS_FILE), { recursive: true })
    const tmp = `${SETTINGS_FILE}.tmp-${process.pid}`
    writeFileSync(tmp, `${JSON.stringify(next, null, 2)}\n`, 'utf8')
    renameSync(tmp, SETTINGS_FILE)
  }

  function dataDir() {
    const settings = readSettings()
    return typeof settings.dataDir === 'string' && isAbsolute(settings.dataDir) ? settings.dataDir : DEFAULT_DIR
  }

  function getDataFile() {
    if (configFile) return configFile
    return join(dataDir(), 'notebook.json')
  }

  function isConfigured() {
    return Boolean(configFile) || Boolean(readSettings().dataDir)
  }

  /** Keep only the fields this plugin owns, so hand edits with extras still read. */
  function normalizePrompt(raw, strict) {
    if (!raw || typeof raw !== 'object') {
      if (strict) throw new Error('提示词格式不正确')
      return null
    }
    const name = typeof raw.name === 'string' ? raw.name.trim() : ''
    if (!name) {
      if (strict) throw new Error('提示词名字不能为空')
      return null
    }
    if (name.length > MAX_NAME) {
      if (strict) throw new Error(`提示词名字不能超过 ${MAX_NAME} 个字符`)
      return null
    }
    let body = typeof raw.body === 'string' ? raw.body : ''
    if (body.length > MAX_TEXT) {
      if (strict) throw new Error('提示词正文过长')
      body = body.slice(0, MAX_TEXT)
    }
    const createdAt = isoOr(raw.createdAt, nowIso())
    return {
      id: typeof raw.id === 'string' && /^[\w-]{1,100}$/.test(raw.id) ? raw.id : newId(),
      name,
      body,
      createdAt,
      updatedAt: isoOr(raw.updatedAt, createdAt),
    }
  }

  function normalizeDoc(raw, strict = false) {
    const source = Array.isArray(raw?.prompts) ? raw.prompts : Array.isArray(raw) ? raw : []
    if (source.length > MAX_PROMPTS && strict) throw new Error('提示词数量过多')
    const list = source.length > MAX_PROMPTS ? source.slice(0, MAX_PROMPTS) : source
    const prompts = []
    const seen = new Set()
    for (const item of list) {
      const prompt = normalizePrompt(item, strict)
      if (!prompt || seen.has(prompt.id)) continue
      seen.add(prompt.id)
      prompts.push(prompt)
    }
    return { version: 1, updatedAt: nowIso(), prompts }
  }

  function readDoc(file) {
    if (!existsSync(file)) return { version: 1, updatedAt: null, prompts: [] }
    const text = readFileSync(file, 'utf8')
    if (!text.trim()) return { version: 1, updatedAt: null, prompts: [] }
    let parsed
    try {
      parsed = JSON.parse(text)
    } catch {
      throw new Error('notebook.json 不是合法 JSON，请修正它或从 .bak 备份恢复')
    }
    return normalizeDoc(parsed)
  }

  function writeDoc(file, doc) {
    mkdirSync(dirname(file), { recursive: true })
    if (existsSync(file)) {
      try {
        copyFileSync(file, `${file}.bak`)
      } catch {
        // A backup is best effort: the atomic replace below still protects the file.
      }
    }
    const tmp = `${file}.tmp-${process.pid}`
    writeFileSync(tmp, `${JSON.stringify(doc, null, 2)}\n`, 'utf8')
    renameSync(tmp, file)
  }

  function savePrompts(prompts) {
    const doc = normalizeDoc({ prompts }, true)
    doc.updatedAt = nowIso()
    const file = getDataFile()
    const task = writeQueue.then(() => {
      writeDoc(file, doc)
      return doc
    })
    writeQueue = task.catch(() => {})
    return task
  }

  function sendJson(res, status, payload) {
    if (res.headersSent) return
    const text = JSON.stringify(payload)
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Length': Buffer.byteLength(text),
      'Cache-Control': 'no-store',
    })
    res.end(text)
  }

  function readBody(req) {
    return new Promise((resolveBody, reject) => {
      let size = 0
      const chunks = []
      req.on('data', (chunk) => {
        size += chunk.length
        if (size > MAX_BODY_BYTES) {
          reject(new Error('请求体过大'))
          req.destroy()
          return
        }
        chunks.push(chunk)
      })
      req.on('end', () => resolveBody(Buffer.concat(chunks).toString('utf8')))
      req.on('error', reject)
    })
  }

  function configPayload() {
    return {
      ok: true,
      configured: isConfigured(),
      dataFile: getDataFile(),
      defaultDir: DEFAULT_DIR,
    }
  }

  function changeDataDir(input) {
    if (typeof input !== 'string' || !input.trim()) throw new Error('请填写文件夹路径')
    const dir = input.trim()
    if (!isAbsolute(dir)) throw new Error('请填写绝对路径')
    const resolved = resolve(dir)
    if (resolved === dirname(resolved)) throw new Error('不能使用磁盘根目录')
    mkdirSync(resolved, { recursive: true })
    const probe = join(resolved, `.dsh-tips-bag-write-test-${process.pid}`)
    writeFileSync(probe, 'ok', 'utf8')
    unlinkSync(probe)
    const nextFile = join(resolved, 'notebook.json')
    const previousFile = getDataFile()
    if (previousFile !== nextFile && existsSync(previousFile) && !existsSync(nextFile)) {
      try {
        copyFileSync(previousFile, nextFile)
      } catch {
        // Moving on without the old prompts is better than blocking the setup.
      }
    }
    saveSettings({ dataDir: resolved })
  }

  async function handle(req, res) {
    const path = new URL(req.url ?? '/', 'http://127.0.0.1').pathname.replace(/\/+$/, '')

    if (path === '/dsh-tips-bag/api/config') {
      if (req.method === 'GET') {
        sendJson(res, 200, configPayload())
        return
      }
      if (req.method === 'POST') {
        const raw = await readBody(req)
        let parsed
        try {
          parsed = JSON.parse(raw)
        } catch {
          sendJson(res, 400, { ok: false, error: '请求不是合法 JSON' })
          return
        }
        try {
          changeDataDir(parsed?.dir)
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error)
          sendJson(res, 400, { ok: false, error: message })
          return
        }
        sendJson(res, 200, configPayload())
        return
      }
      res.writeHead(405, { Allow: 'GET, POST', 'Content-Type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }))
      return
    }

    if (path !== '/dsh-tips-bag/api/prompts') {
      sendJson(res, 404, { ok: false, error: 'Not found' })
      return
    }

    if (req.method === 'GET') {
      const file = getDataFile()
      sendJson(res, 200, { ok: true, dataFile: file, data: readDoc(file) })
      return
    }

    if (req.method === 'PUT') {
      const raw = await readBody(req)
      let parsed
      try {
        parsed = JSON.parse(raw)
      } catch {
        sendJson(res, 400, { ok: false, error: '请求不是合法 JSON' })
        return
      }
      if (!Array.isArray(parsed?.prompts)) {
        sendJson(res, 400, { ok: false, error: '缺少 prompts 数组' })
        return
      }
      let doc
      try {
        doc = await savePrompts(parsed.prompts)
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        sendJson(res, 400, { ok: false, error: message })
        return
      }
      sendJson(res, 200, { ok: true, dataFile: getDataFile(), data: doc })
      return
    }

    res.writeHead(405, { Allow: 'GET, PUT', 'Content-Type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }))
  }

  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'prefix',
        path: '/dsh-tips-bag/api',
        handler: async (req, res) => {
          try {
            await handle(req, res)
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error)
            sendJson(res, 500, { ok: false, error: message })
          }
        },
      }),
    'dsh-tips-bag: notebook file route',
  )

  ctx.logger?.info?.(`dsh-tips-bag: prompts file at ${getDataFile()}`)
}
