const { buildFramePayload, buildQn, buildDataTime } = require('./hj212')

function getEnabledConcurrentDevices(config) {
  return (config.concurrentMnList || [])
    .filter(item => item.enabled && String(item.mn || '').trim())
    .map(item => ({
      mn: String(item.mn).trim(),
      period: item.period || 'hour'
    }))
}

function buildConcurrentRoundPayloads(config, roundIndex = 0) {
  const devices = getEnabledConcurrentDevices(config)
  if (devices.length === 0) {
    throw new Error('请至少启用一个有效的 MN')
  }

  return devices.map((device, deviceIndex) => {
    const qnIndex = roundIndex * 1000 + deviceIndex
    const baseDataTime = config.dataTime || buildDataTime(device.period)

    const payload = buildFramePayload({
      ...config,
      mn: device.mn,
      period: device.period,
      index: roundIndex,
      baseDataTime,
      qn: buildQn(qnIndex)
    })

    return {
      ...payload,
      mn: device.mn,
      period: device.period,
      deviceIndex,
      roundIndex
    }
  })
}

function validateConcurrentConfig(config) {
  const devices = getEnabledConcurrentDevices(config)
  if (devices.length === 0) {
    throw new Error('请至少启用一个有效的 MN')
  }
  if (!config.factors?.length) {
    throw new Error('请至少选择一个监测因子')
  }

  const runMode = config.concurrentRunMode || 'count'
  if (runMode === 'count') {
    const rounds = Number(config.concurrentRoundCount) || 0
    if (rounds < 1) {
      throw new Error('发送轮次至少为 1')
    }
  } else {
    const sec = Number(config.concurrentDurationSec) || 0
    if (sec < 1) {
      throw new Error('持续发送时长至少为 1 秒')
    }
  }
}

module.exports = {
  getEnabledConcurrentDevices,
  buildConcurrentRoundPayloads,
  validateConcurrentConfig
}
