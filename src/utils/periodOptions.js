export function getPeriodOptions(monitor) {
  const minute =
    monitor === 'gas'
      ? { value: 'minute', name: '分钟', cn: '2051' }
      : { value: 'minute', name: '实时', cn: '2011' }
  return [
    minute,
    { value: 'hour', name: '小时', cn: '2061' },
    { value: 'day', name: '日', cn: '2031' }
  ]
}

export function getPeriodLabel(monitor, period) {
  const item = getPeriodOptions(monitor).find(p => p.value === period)
  return item ? `${item.name} (${item.cn})` : period
}
