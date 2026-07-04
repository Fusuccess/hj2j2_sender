const { generateMinuteValue, generateStatValues, isFlowCode } = require('./randomValue')

function buildCpContent({ period, dataTime, factors, customValues }) {
  const segments = [`DataTime=${dataTime}`]

  for (const factor of factors) {
    const code = factor.code.toLowerCase()
    const custom = customValues[code]
    const dataType = factor.defaultDataType

    if (period === 'minute') {
      const rtd = generateMinuteValue(dataType, custom)
      segments.push(`${code}-Rtd=${rtd},${code}-Flag=N`)
    } else {
      const stats = generateStatValues(dataType, custom, code)
      let part = `${code}-Min=${stats.min},${code}-Avg=${stats.avg},${code}-Max=${stats.max}`
      if (isFlowCode(code) || factor.emissionUnit) {
        part += `,${code}-Cou=${stats.cou}`
      }
      part += `,${code}-Flag=N`
      segments.push(part)
    }
  }

  return segments.join(';')
}

module.exports = { buildCpContent }
