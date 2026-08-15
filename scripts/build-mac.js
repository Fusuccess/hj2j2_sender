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
const enableSign = process.env.MAC_SIGN === '1'
console.log(`Using PYTHON_PATH=${pythonPath}`)
console.log(
  enableSign
    ? 'MAC_SIGN=1：使用本机开发者证书签名（需能访问 Apple 时间戳服务 timestamp.apple.com）'
    : '本地打包：跳过开发者证书签名，避免时间戳服务器不可达失败（需要正式签名时：MAC_SIGN=1 npm run build:mac）'
)

const builderArgs = [
  'electron-builder',
  '--mac',
  `--${arch}`,
  // 默认显式关闭签名；开启 MAC_SIGN 时交给本机证书自动发现
  ...(enableSign ? [] : ['--config.mac.identity=null'])
]

execSync(`npx ${builderArgs.join(' ')}`, {
  stdio: 'inherit',
  cwd: root,
  env: {
    ...process.env,
    PYTHON_PATH: pythonPath,
    ELECTRON_MIRROR: process.env.ELECTRON_MIRROR || 'https://npmmirror.com/mirrors/electron/',
    ELECTRON_BUILDER_BINARIES_MIRROR:
      process.env.ELECTRON_BUILDER_BINARIES_MIRROR ||
      'https://npmmirror.com/mirrors/electron-builder-binaries/',
    CSC_IDENTITY_AUTO_DISCOVERY: enableSign ? 'true' : 'false'
  }
})
