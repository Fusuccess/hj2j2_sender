const fs = require('fs')
const path = require('path')
const { execSync } = require('child_process')
const sharp = require('sharp')
const toIco = require('to-ico')

const root = path.join(__dirname, '..')
const svgPath = path.join(root, 'public/logo.svg')
const buildDir = path.join(root, 'build')
const iconsetDir = path.join(buildDir, 'icon.iconset')

const ICNS_MAP = [
  [16, 'icon_16x16.png'],
  [32, 'icon_16x16@2x.png'],
  [32, 'icon_32x32.png'],
  [64, 'icon_32x32@2x.png'],
  [128, 'icon_128x128.png'],
  [256, 'icon_128x128@2x.png'],
  [256, 'icon_256x256.png'],
  [512, 'icon_256x256@2x.png'],
  [512, 'icon_512x512.png'],
  [1024, 'icon_512x512@2x.png']
]

const ICO_SIZES = [16, 24, 32, 48, 64, 128, 256]

async function main() {
  const svg = fs.readFileSync(svgPath)
  fs.mkdirSync(buildDir, { recursive: true })

  await sharp(svg).resize(512, 512).png().toFile(path.join(buildDir, 'icon.png'))
  await sharp(svg).resize(1024, 1024).png().toFile(path.join(buildDir, 'icon@2x.png'))

  const icoBuffers = await Promise.all(
    ICO_SIZES.map(size => sharp(svg).resize(size, size).png().toBuffer())
  )
  fs.writeFileSync(path.join(buildDir, 'icon.ico'), await toIco(icoBuffers))

  if (fs.existsSync(iconsetDir)) {
    fs.rmSync(iconsetDir, { recursive: true, force: true })
  }
  fs.mkdirSync(iconsetDir, { recursive: true })

  for (const [size, name] of ICNS_MAP) {
    await sharp(svg).resize(size, size).png().toFile(path.join(iconsetDir, name))
  }

  const icnsPath = path.join(buildDir, 'icon.icns')
  try {
    execSync(`iconutil -c icns "${iconsetDir}" -o "${icnsPath}"`, { stdio: 'pipe' })
  } catch {
    console.warn('icon.icns 生成跳过（非 macOS 或 iconutil 不可用，打包时将使用 icon.png 自动转换）')
  }
  fs.rmSync(iconsetDir, { recursive: true, force: true })

  console.log('Icons generated in build/: icon.png, icon.ico, icon.icns')
}

main().catch(error => {
  console.error(error)
  process.exit(1)
})
