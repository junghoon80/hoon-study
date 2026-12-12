import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.mjs': 'text/javascript',
  '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.json': 'application/json', '.wasm': 'application/wasm', '.txt': 'text/plain',
}
const dist = fileURLToPath(new URL('../dist/', import.meta.url))

export function previewServer(prefix = '/') {
  return createServer(async (request, response) => {
    try {
      const {pathname} = new URL(request.url, 'http://localhost')
      if (request.method !== 'GET' || !pathname.startsWith(prefix)) throw Error()
      let file = decodeURIComponent(pathname.slice(prefix.length))
      if (!file || file.endsWith('/')) file += 'index.html'
      if (!file.split('/').every(part => /^[a-zA-Z0-9_-][a-zA-Z0-9._-]*$/.test(part))) throw Error()
      const bytes = await readFile(join(dist, file))
      response.writeHead(200, {'Content-Type': types[extname(file)] ?? 'application/octet-stream'}).end(bytes)
    } catch {
      response.writeHead(404).end()
    }
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  previewServer().listen(4173, '127.0.0.1', () => console.log('Hoon · http://127.0.0.1:4173/'))
}
