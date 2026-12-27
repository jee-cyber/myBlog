import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { request, type IncomingMessage } from 'node:http'
import { resolve } from 'node:path'
import { createInterface } from 'node:readline'
import type { Plugin } from 'vite'
import { createPublisher } from './publish'

function allowed(req: IncomingMessage, https: boolean) {
  const { host = '', origin } = req.headers
  const local = ['::1', '127.0.0.1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress ?? '')
  const sameOrigin = origin === (https ? 'https://' : 'http://') + host
  return local && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)
    && (sameOrigin || (origin === undefined && req.method === 'GET'))
    && req.headers['x-blog-admin'] === '1'
}

// The browser never receives the token or the random loopback port.
export default function admin(): Plugin {
  return {
    name: 'local-blog-admin',
    apply: 'serve',
    config: () => ({
      server: {
        watch: { ignored: ['**/.blog-private/**', '**/backend/target/**'] },
        fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.blog-private/**'] },
      },
    }),
    async configureServer(server) {
      const { root, base, mode } = server.config
      if (mode !== 'admin') return
      const token = randomUUID()
      const java = spawn('java', ['-jar', resolve('backend/target/myblog-admin.jar'), root], {
        env: { ...process.env, BLOG_ADMIN_TOKEN: token },
        stdio: ['pipe', 'pipe', 'inherit'],
      })
      server.httpServer?.once('close', () => java.stdin.end())
      const port = await new Promise<number>((resolve, reject) => {
        java.once('error', reject)
        java.once('exit', () => reject(new Error('Java 后台启动失败，请检查终端日志')))
        createInterface({ input: java.stdout }).on('line', line => {
          if (/^READY \d+$/.test(line)) resolve(Number(line.slice(6)))
          else server.config.logger.info(line)
        })
      })
      server.middlewares.use(base + 'admin', (_, res, next) => {
        res.setHeader('X-Frame-Options', 'DENY')
        next()
      })
      const publish = createPublisher(root, async () => {
        const response = await fetch('http://127.0.0.1:' + port + '/', {
          headers: { 'X-Admin-Token': token }, redirect: 'error', signal: AbortSignal.timeout(15_000),
        })
        if (!response.ok) throw new Error('无法读取本地版本')
        return response.json()
      })
      server.middlewares.use(base + 'admin/api', (req, res) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8')
        res.setHeader('Cache-Control', 'no-store')
        if (!allowed(req, !!server.config.server.https)) {
          res.statusCode = 403
          res.end(JSON.stringify({ error: '请使用本机 localhost 或 127.0.0.1 打开管理后台' }))
          return
        }
        if (req.url === '/publish') {
          void publish(req, res)
          return
        }
        const upstream = request({
          hostname: '127.0.0.1', port, path: req.url, method: req.method,
          headers: { 'X-Admin-Token': token, 'Content-Type': req.headers['content-type'] ?? '' },
        }, response => {
          res.statusCode = response.statusCode ?? 502
          response.pipe(res)
        })
        upstream.on('error', () => {
          res.statusCode = 502
          res.end(JSON.stringify({ error: 'Java 服务连接失败，请重新运行 pnpm admin' }))
        })
        req.pipe(upstream)
      })
    },
  }
}
