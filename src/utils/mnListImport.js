let xlsxModulePromise = null

async function loadXlsx() {
  if (!xlsxModulePromise) {
    xlsxModulePromise = import('xlsx')
  }
  return xlsxModulePromise
}

const PERIOD_ALIASES = {
  minute: new Set(['minute', '实时', '分钟', '2011', '2051']),
  hour: new Set(['hour', '小时', '2061']),
  day: new Set(['day', '日', '2031'])
}

const ENABLED_TRUE = new Set(['1', 'true', '是', 'y', 'yes', '启用'])
const ENABLED_FALSE = new Set(['0', 'false', '否', 'n', 'no', '停用'])

const HEADER_ALIASES = {
  mn: new Set(['mn', '设备mn', '设备编号']),
  enabled: new Set(['启用', 'enabled', '是否启用']),
  period: new Set(['数据类型', 'period', 'datatype', '类型'])
}

export const MN_LIST_TEMPLATE_FILENAME = 'mn-list-template.xlsx'

function stripBom(text) {
  return String(text || '').replace(/^\uFEFF/, '')
}

function detectDelimiter(line) {
  const tabs = (line.match(/\t/g) || []).length
  const commas = (line.match(/,/g) || []).length
  return tabs > commas ? '\t' : ','
}

function splitLine(line, delimiter) {
  const cells = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i += 1
      } else {
        inQuotes = !inQuotes
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(current.trim())
      current = ''
    } else {
      current += ch
    }
  }

  cells.push(current.trim())
  return cells
}

function normalizeHeader(cell) {
  return String(cell || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
}

function resolveHeaderIndex(headers) {
  const index = { mn: 0, enabled: 1, period: 2 }
  headers.forEach((header, i) => {
    const key = normalizeHeader(header)
    if (HEADER_ALIASES.mn.has(key)) index.mn = i
    if (HEADER_ALIASES.enabled.has(key)) index.enabled = i
    if (HEADER_ALIASES.period.has(key)) index.period = i
  })
  return index
}

function isHeaderRow(cells) {
  return cells.some(cell => {
    const key = normalizeHeader(cell)
    return (
      HEADER_ALIASES.mn.has(key) ||
      HEADER_ALIASES.enabled.has(key) ||
      HEADER_ALIASES.period.has(key)
    )
  })
}

function cellToString(raw) {
  if (raw === null || raw === undefined) return ''
  if (typeof raw === 'boolean') return raw ? '1' : '0'
  if (typeof raw === 'number') {
    if (Number.isFinite(raw) && Number.isInteger(raw)) {
      return String(raw)
    }
    return String(raw)
  }
  return String(raw).trim()
}

function normalizeTableRows(tableRows) {
  return tableRows
    .map(row => (Array.isArray(row) ? row : [row]).map(cellToString))
    .filter(row => row.some(cell => cell))
}

export function parseEnabled(raw) {
  const value = String(raw ?? '1')
    .trim()
    .toLowerCase()
  if (ENABLED_FALSE.has(value)) return false
  if (ENABLED_TRUE.has(value)) return true
  throw new Error(`无法识别启用状态「${raw}」，请使用 1/0 或 是/否`)
}

export function parsePeriod(raw) {
  const value = String(raw || '')
    .trim()
    .toLowerCase()
  if (!value) return 'hour'

  for (const [period, aliases] of Object.entries(PERIOD_ALIASES)) {
    if (aliases.has(value) || aliases.has(String(raw || '').trim())) {
      return period
    }
  }

  throw new Error(`无法识别数据类型「${raw}」，可用：实时/分钟/小时/日 或 2011/2061/2031`)
}

export function createMnRow({ mn, enabled = true, period = 'hour' } = {}) {
  return {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    enabled: Boolean(enabled),
    mn: String(mn || '').trim(),
    period
  }
}

export function buildMnListTemplateRows(monitor = 'water') {
  const minuteLabel = monitor === 'gas' ? '分钟' : '实时'
  return [
    ['MN', '启用', '数据类型'],
    ['410000000000001', '1', minuteLabel],
    ['410000000000002', '1', '小时'],
    ['410000000000003', '0', '日']
  ]
}

export function buildMnListTemplateCsv(monitor = 'water') {
  return buildMnListTemplateRows(monitor)
    .map(row => row.join(','))
    .join('\n')
}

export function parseMnListTable(tableRows) {
  const lines = normalizeTableRows(tableRows)

  if (lines.length === 0) {
    return { rows: [], errors: [{ line: 0, message: '文件为空' }] }
  }

  const firstCells = lines[0]
  const hasHeader = isHeaderRow(firstCells)
  const columnIndex = hasHeader ? resolveHeaderIndex(firstCells) : { mn: 0, enabled: 1, period: 2 }
  const dataLines = hasHeader ? lines.slice(1) : lines

  const rows = []
  const errors = []

  dataLines.forEach((cells, offset) => {
    const lineNo = hasHeader ? offset + 2 : offset + 1

    if (cells.every(cell => !cell)) return

    try {
      const mn = String(cells[columnIndex.mn] ?? '').trim()
      if (!mn) {
        throw new Error('MN 不能为空')
      }

      const enabledRaw = cells[columnIndex.enabled]
      const periodRaw = cells[columnIndex.period]

      rows.push(
        createMnRow({
          mn,
          enabled: enabledRaw === undefined || enabledRaw === '' ? true : parseEnabled(enabledRaw),
          period: parsePeriod(periodRaw)
        })
      )
    } catch (error) {
      errors.push({
        line: lineNo,
        message: error.message || String(error)
      })
    }
  })

  return { rows, errors }
}

export function parseMnListText(text) {
  const normalized = stripBom(text)
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
  const lines = normalized
    .split('\n')
    .map(line => line.trim())
    .filter(line => line && !line.startsWith('#'))

  if (lines.length === 0) {
    return { rows: [], errors: [{ line: 0, message: '文件为空' }] }
  }

  const delimiter = detectDelimiter(lines[0])
  const tableRows = lines.map(line => splitLine(line, delimiter))
  return parseMnListTable(tableRows)
}

export async function parseMnListXlsx(buffer) {
  const XLSX = await loadXlsx()
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: false })
  const sheetName = workbook.SheetNames[0]
  if (!sheetName) {
    return { rows: [], errors: [{ line: 0, message: 'Excel 文件无工作表' }] }
  }

  const sheet = workbook.Sheets[sheetName]
  const tableRows = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: '',
    raw: false
  })

  return parseMnListTable(tableRows)
}

function isExcelFile(file) {
  const name = String(file?.name || '').toLowerCase()
  return (
    name.endsWith('.xlsx') ||
    name.endsWith('.xls') ||
    file?.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
    file?.type === 'application/vnd.ms-excel'
  )
}

export async function parseMnListFile(file) {
  if (!file) {
    return { rows: [], errors: [{ line: 0, message: '未选择文件' }] }
  }

  if (isExcelFile(file)) {
    const buffer = await file.arrayBuffer()
    return parseMnListXlsx(buffer)
  }

  const text = await file.text()
  return parseMnListText(text)
}

export function downloadTextFile(filename, content) {
  const blob = new Blob(['\uFEFF', content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function downloadMnListTemplate(monitor = 'water') {
  return downloadMnListTemplateXlsx(monitor)
}

export async function downloadMnListTemplateXlsx(monitor = 'water') {
  const XLSX = await loadXlsx()
  const rows = buildMnListTemplateRows(monitor)
  const worksheet = XLSX.utils.aoa_to_sheet(rows)

  rows.slice(1).forEach((_, rowIndex) => {
    const cellRef = XLSX.utils.encode_cell({ c: 0, r: rowIndex + 1 })
    if (worksheet[cellRef]) {
      worksheet[cellRef].t = 's'
      worksheet[cellRef].z = '@'
    }
  })

  worksheet['!cols'] = [{ wch: 22 }, { wch: 8 }, { wch: 12 }]

  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'MN列表')
  XLSX.writeFile(workbook, MN_LIST_TEMPLATE_FILENAME)
}
