const { generateMinuteValue, generateStatValues, isFlowCode } = require('./randomValue')

function resolveOutputCode(factor, factorCodeMode) {
  const standardCode = factor.code.toLowerCase()
  if (factorCodeMode === 'legacy' && factor.aliasCode) {
    return String(factor.aliasCode).trim()
  }
  return standardCode
}

function buildCpContent({ period, dataTime, factors, customValues, factorCodeMode = 'standard' }) {
  const segments = [`DataTime=${dataTime}`]

  for (const factor of factors) {
    const standardCode = factor.code.toLowerCase()
    const outputCode = resolveOutputCode(factor, factorCodeMode)
    const custom = customValues[standardCode]
    const dataType = factor.defaultDataType

    if (period === 'minute') {
      const rtd = generateMinuteValue(dataType, custom)
      segments.push(`${outputCode}-Rtd=${rtd},${outputCode}-Flag=N`)
    } else {
      const stats = generateStatValues(dataType, custom, standardCode)
      let part = `${outputCode}-Min=${stats.min},${outputCode}-Avg=${stats.avg},${outputCode}-Max=${stats.max}`
      if (isFlowCode(standardCode) || factor.emissionUnit) {
        part += `,${outputCode}-Cou=${stats.cou}`
      }
      part += `,${outputCode}-Flag=N`
      segments.push(part)
    }
  }

  return segments.join(';')
}

module.exports = { buildCpContent, resolveOutputCode }
