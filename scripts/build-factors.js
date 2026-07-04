const fs = require('fs')
const path = require('path')

const TSV_PATH = path.resolve(__dirname, 'outlet-factor-metadata.tsv')
const FALLBACK_TSV = path.resolve(
  __dirname,
  '../../EcoFlowDm/biome-common/src/main/resources/hj212/outlet-factor-metadata.tsv'
)
const OUT_PATH = path.resolve(__dirname, '../src/data/factors.json')

const DEFAULT_WATER = ['w00000', 'w01001', 'w01018', 'w21003', 'w21011']
const DEFAULT_GAS = ['a34013', 'a21026', 'a21002', 'a24088']

function parseTsv(content) {
  const lines = content.split(/\r?\n/).filter(Boolean)
  const water = []
  const gas = []

  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split('\t')
    if (parts.length < 7) continue

    const item = {
      code: parts[1].toLowerCase(),
      name: parts[2],
      aliasCode: parts[3] || null,
      concentrationUnit: parts[4] || null,
      emissionUnit: parts[5] || null,
      defaultDataType: parts[6] || null
    }

    if (parts[0] === '废水') {
      water.push(item)
    } else if (parts[0] === '废气') {
      gas.push(item)
    }
  }

  return { water, gas, defaultWater: DEFAULT_WATER, defaultGas: DEFAULT_GAS }
}

function main() {
  const source = fs.existsSync(TSV_PATH) ? TSV_PATH : FALLBACK_TSV
  const content = fs.readFileSync(source, 'utf8')
  const data = parseTsv(content)
  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true })
  fs.writeFileSync(OUT_PATH, JSON.stringify(data, null, 2), 'utf8')
  console.log(`Generated ${OUT_PATH}: water=${data.water.length}, gas=${data.gas.length}`)
}

main()
