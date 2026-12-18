// Serves dist/ like Netlify does: SPA fallback + the headers from public/_headers.
// Usage: npm run build && node scripts/serve-dist.mjs   (http://localhost:5181)
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'

const root = join(import.meta.dirname, '..', 'dist')
const port = Number(process.env.PORT) || 5181
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain',
}

function parseHeaders() {
  const rules = []
  let cur = null
  for (const line of readFileSync(join(root, '_headers'), 'utf8').split('\n')) {
    if (!line.trim()) continue
    if (!/^\s/.test(line)) rules.push((cur = { path: line.trim(), headers: {} }))
    else if (cur) {
      const i = line.indexOf(':')
      cur.headers[line.slice(0, i).trim()] = line.slice(i + 1).trim()
    }
  }
  return rules
}
const rules = parseHeaders()
const matches = (pattern, path) => (pattern.endsWith('*') ? path.startsWith(pattern.slice(0, -1)) : pattern === path)

createServer((req, res) => {
  const url = new URL(req.url, 'http://x')
  let file = normalize(join(root, decodeURIComponent(url.pathname)))
  if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) file = join(root, 'index.html')
  for (const r of rules) if (matches(r.path, url.pathname)) for (const [k, v] of Object.entries(r.headers)) res.setHeader(k, v)
  res.setHeader('Content-Type', types[extname(file)] ?? 'application/octet-stream')
  createReadStream(file).pipe(res)
}).listen(port, () => console.log(`dist served on http://localhost:${port}`))
