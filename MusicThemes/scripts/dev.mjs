import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const PORT = 5273
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const vite = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js')

async function hearsayAlreadyUp() {
  try {
    const res = await fetch(`http://127.0.0.1:${PORT}/`, { signal: AbortSignal.timeout(1500) })
    const html = await res.text()
    return html.includes('HearSay')
  } catch {
    return false
  }
}

if (await hearsayAlreadyUp()) {
  console.log(`HearSay is already running → http://localhost:${PORT}/`)
  process.exit(0)
}

const child = spawn(process.execPath, [vite, '--host'], {
  cwd: root,
  stdio: 'inherit',
})
child.on('exit', (code, signal) => {
  if (signal) process.exit(1)
  process.exit(code ?? 1)
})
