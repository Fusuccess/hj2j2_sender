const FLOW_CODES = new Set(['w00000', 'a00000'])

function parseDataType(defaultDataType) {
  if (!defaultDataType || defaultDataType === '-') {
    return { totalDigits: 4, decimalPlaces: 2 }
  }
  const match = /^N(\d+)(?:\.(\d+))?$/.exec(defaultDataType.trim())
  if (!match) {
    return { totalDigits: 4, decimalPlaces: 2 }
  }
  const totalDigits = Number(match[1])
  const decimalPlaces = match[2] != null ? Number(match[2]) : 0
  return { totalDigits, decimalPlaces }
}

function randomInRange(min, max, decimalPlaces) {
  const value = min + Math.random() * (max - min)
  return formatNumber(value, decimalPlaces)
}

function formatNumber(value, decimalPlaces) {
  if (decimalPlaces <= 0) {
    return String(Math.round(value))
  }
  return value.toFixed(decimalPlaces)
}

function maxIntegerPart(totalDigits, decimalPlaces) {
  const intDigits = Math.max(1, totalDigits - decimalPlaces)
  return Math.pow(10, intDigits) - 1
}

function generateRandomValue(defaultDataType) {
  const { totalDigits, decimalPlaces } = parseDataType(defaultDataType)
  const maxInt = maxIntegerPart(totalDigits, decimalPlaces)
  const min = decimalPlaces > 0 ? Math.pow(10, -decimalPlaces) : 1
  const max = maxInt + (decimalPlaces > 0 ? 1 - Math.pow(10, -decimalPlaces) : 0)
  return randomInRange(min, max, decimalPlaces)
}

function generateStatValues(defaultDataType, customAvg, code) {
  const { totalDigits, decimalPlaces } = parseDataType(defaultDataType)
  const avg = customAvg != null && customAvg !== ''
    ? Number(customAvg)
    : Number(generateRandomValue(defaultDataType))

  const spread = Math.max(avg * 0.1, Math.pow(10, -Math.max(decimalPlaces, 1)))
  let min = Math.max(avg - spread, 0)
  let max = avg + spread

  if (min >= avg) {
    min = avg * 0.9
  }
  if (max <= avg) {
    max = avg * 1.1
  }

  const couBase = FLOW_CODES.has(code) ? avg * 80 : avg * 2
  const cou = couBase + Math.random() * couBase * 0.2

  return {
    min: formatNumber(min, decimalPlaces),
    avg: formatNumber(avg, decimalPlaces),
    max: formatNumber(max, decimalPlaces),
    cou: formatNumber(cou, Math.min(decimalPlaces + 1, 4))
  }
}

function generateMinuteValue(defaultDataType, customValue) {
  if (customValue != null && customValue !== '') {
    return String(customValue)
  }
  return generateRandomValue(defaultDataType)
}

module.exports = {
  generateRandomValue,
  generateStatValues,
  generateMinuteValue,
  formatNumber,
  isFlowCode: code => FLOW_CODES.has(code)
}
