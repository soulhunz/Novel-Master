import { Buffer } from 'node:buffer'

export default function aiProxy ({ url, key, model }) {
  return {
    name: 'novel-master-ai-proxy',
    configureServer (server) {
      const path = `${server.config.base}api/ai/chat`
      server.middlewares.use(async (request, response, next) => {
        if (request.url !== path) return next()
        const send = (status, body) => {
          if (response.destroyed) return
          response.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' })
          response.end(body)
        }
        if (request.method !== 'POST' || !request.headers['content-type']?.startsWith('application/json')) {
          return send(405, '{}')
        }
        const local = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])
        const host = request.headers.host || ''
        if (!local.has(request.socket.remoteAddress) ||
          !/^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host) ||
          request.headers.origin !== `http://${host}`) return send(403, '{}')

        const abort = new AbortController()
        response.on('close', () => abort.abort())
        try {
          const chunks = []
          let size = 0
          for await (const chunk of request.iterator({ destroyOnReturn: false })) {
            size += chunk.length
            if (size > 256_000) return send(413, '{}')
            chunks.push(chunk)
          }
          const { messages, response_format } = JSON.parse(Buffer.concat(chunks).toString('utf8'))
          if (!Array.isArray(messages) || messages.length !== 2 ||
            messages[0]?.role !== 'system' || messages[1]?.role !== 'user' ||
            !messages.every(message => typeof message.content === 'string')) return send(400, '{}')
          const upstream = await fetch(url, {
            method: 'POST',
            redirect: 'error',
            headers: { 'content-type': 'application/json', ...(key && { authorization: `Bearer ${key}` }) },
            body: JSON.stringify({
              model, messages: messages.map(({ role, content }) => ({ role, content })),
              ...(response_format?.type === 'json_object' && { response_format: { type: 'json_object' } })
            }),
            signal: AbortSignal.any([abort.signal, AbortSignal.timeout(115_000)])
          })
          send(upstream.status, upstream.ok ? await upstream.text() : '{}')
        } catch (error) {
          if (error.name === 'AbortError') return
          send(error.name === 'SyntaxError' ? 400 : error.name === 'TimeoutError' ? 504 : 502, '{}')
        }
      })
    }
  }
}
