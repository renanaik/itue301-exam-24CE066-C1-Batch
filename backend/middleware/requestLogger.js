import { performance } from 'node:perf_hooks'

export default function requestLogger(req, res, next) {
  const start = performance.now()
  res.on('finish', () => {
    console.info(`[${req.method}] [${req.path}] [${res.statusCode}] [${(performance.now() - start).toFixed(2)} ms]`)
  })
  next()
}
