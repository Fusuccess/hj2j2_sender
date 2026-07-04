export const ST_LABELS = {
  '31': { type: 'gas', label: '废气', desc: '大气污染源' },
  '32': { type: 'water', label: '废水', desc: '水污染源' },
  '91': { type: 'system', label: '系统交互', desc: '平台应答/交互' }
}

export const CN_LABELS = {
  '2011': { period: '实时数据', desc: '废水实时' },
  '2051': { period: '分钟数据', desc: '废气分钟' },
  '2061': { period: '小时数据', desc: '小时统计' },
  '2031': { period: '日数据', desc: '日统计' },
  '9014': { period: '应答', desc: '平台应答' },
  '9011': { period: '请求应答', desc: '请求应答' },
  '9012': { period: '执行结果', desc: '执行结果' }
}

export const STAT_LABELS = {
  Rtd: '实时值',
  Min: '最小值',
  Avg: '平均值',
  Max: '最大值',
  Cou: '累计值',
  ZsMin: '折算最小值',
  ZsAvg: '折算平均值',
  ZsMax: '折算最大值',
  Flag: '数据标记',
  SampleTime: '采样时间'
}

export const FLAG_LABELS = {
  N: '正常',
  F: '故障',
  M: '维护',
  S: '超标',
  D: '设备故障',
  C: '校准',
  T: '超时',
  B: '离线',
  K: '质控'
}

export const QN_RTN_LABELS = {
  '1': '准备执行',
  '2': '执行失败',
  '3': '密码错误',
  '4': 'MN 不存在',
  '5': 'ST 不匹配',
  '6': 'CN 不支持',
  '7': '接收异常',
  '8': '接收正常',
  '9': '系统繁忙',
  '100': '无数据'
}

export const EXE_RTN_LABELS = {
  '1': '成功',
  '2': '失败',
  '3': '密码错误',
  '4': 'MN 不存在'
}

export function resolveStLabel(st) {
  return ST_LABELS[st] || { type: 'unknown', label: `ST=${st}`, desc: '未知系统类型' }
}

export function resolveCnLabel(cn) {
  return CN_LABELS[cn] || { period: `CN=${cn}`, desc: '未知命令编码' }
}

export function resolveFlagLabel(flag) {
  if (!flag) return '-'
  return FLAG_LABELS[flag.toUpperCase()] || flag
}

export function resolveQnRtnLabel(code) {
  if (code == null || code === '') return '-'
  return QN_RTN_LABELS[String(code)] || `QnRtn=${code}`
}

export function resolveExeRtnLabel(code) {
  if (code == null || code === '') return '-'
  return EXE_RTN_LABELS[String(code)] || `ExeRtn=${code}`
}
