const { execSync } = require('child_process')
const path = require('path')

const root = path.join(__dirname, '..')
const arch = process.argv[2] || 'arm64'

function resolvePythonPath() {
  if (process.env.PYTHON_PATH) return process.env.PYTHON_PATH

  const candidates = ['/usr/bin/python3', '/opt/homebrew/bin/python3', '/usr/local/bin/python3']
  for (const candidate of candidates) {
    try {
      execSync(`"${candidate}" -c "import plistlib"`, { stdio: 'ignore' })
      return candidate
    } catch {
      // try next
    }
  }

  return execSync('command -v python3', { encoding: 'utf8', cwd: root }).trim()
}

const pythonPath = resolvePythonPath()
console.log(`Using PYTHON_PATH=${pythonPath}`)

execSync(`npx electron-builder --mac --${arch}`, {
  stdio: 'inherit',
  cwd: root,
  env: { ...process.env, PYTHON_PATH: pythonPath }
})
