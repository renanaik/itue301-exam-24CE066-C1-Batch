import assert from 'node:assert/strict'
import { gzipSync } from 'node:zlib'
import { build } from 'vite'

const lazyDeclaration = "const AgentPanel = lazy(() => import('./pages/AgentPanel'))"

async function measure(eager) {
  const result = await build({
    logLevel: 'error',
    build: { write: false },
    plugins: eager ? [{
      name: 'measure-eager-agent-panel',
      enforce: 'pre',
      transform(source, id) {
        if (!id.endsWith('/src/App.jsx')) return
        assert.ok(source.includes(lazyDeclaration), 'Update the eager build to match App.jsx.')
        return source.replace(lazyDeclaration, "import AgentPanel from './pages/AgentPanel'")
      },
    }] : [],
  })
  const chunks = result.output.filter((file) => file.type === 'chunk')
  const byName = new Map(chunks.map((chunk) => [chunk.fileName, chunk]))
  const initial = new Set()
  function visit(chunk) {
    if (initial.has(chunk)) return
    initial.add(chunk)
    chunk.imports.forEach((name) => visit(byName.get(name)))
  }
  chunks.filter((chunk) => chunk.isEntry).forEach(visit)
  const panel = chunks.find((chunk) => chunk.name === 'AgentPanel')
  assert.equal(Boolean(panel), !eager)
  return { initial: size(initial), panel: panel && size([panel]) }
}

function size(chunks) {
  let bytes = 0
  let gzip = 0
  for (const { code } of chunks) {
    bytes += Buffer.byteLength(code)
    gzip += gzipSync(code, { level: 9 }).byteLength
  }
  return { bytes, gzip }
}

const eager = await measure(true)
const lazy = await measure(false)
console.table({
  'Eager initial JavaScript': eager.initial,
  'Lazy initial JavaScript': lazy.initial,
  'Lazy AgentPanel chunk': lazy.panel,
})
