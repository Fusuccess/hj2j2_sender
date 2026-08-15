/** HJ 212—2025 系统编码（ST） */
export const ST_LABELS = {
  '21': { type: 'water', label: '地表水', desc: '地表水环境质量监测' },
  '22': { type: 'gas', label: '环境空气', desc: '环境空气质量监测' },
  '23': { type: 'noise', label: '声环境', desc: '声环境质量监测' },
  '24': { type: 'water', label: '地下水', desc: '地下水环境质量监测' },
  '25': { type: 'soil', label: '土壤', desc: '土壤环境质量监测' },
  '26': { type: 'water', label: '海水', desc: '海水质量监测' },
  '27': { type: 'gas', label: 'VOCs', desc: '挥发性有机物监测' },
  '28': { type: 'lab', label: '自动实验室', desc: '自动化实验室监测' },
  '31': { type: 'gas', label: '大气源', desc: '大气环境污染源' },
  '32': { type: 'water', label: '地表水体源', desc: '地表水体环境污染源' },
  '33': { type: 'water', label: '地下水体源', desc: '地下水体环境污染源' },
  '34': { type: 'water', label: '海洋源', desc: '海洋环境污染源' },
  '35': { type: 'soil', label: '土壤源', desc: '土壤环境污染源' },
  '91': { type: 'system', label: '系统交互', desc: '平台应答/交互' }
}

/** 水环境类监测设备可选 ST */
export const WATER_ST_OPTIONS = ['21', '24', '26', '32', '33', '34']

/** 大气环境类监测设备可选 ST */
export const GAS_ST_OPTIONS = ['22', '27', '31']

export const DEFAULT_ST = {
  water: '32',
  gas: '31'
}

export function getStOptions(monitor) {
  const codes = monitor === 'gas' ? GAS_ST_OPTIONS : WATER_ST_OPTIONS
  return codes.map(code => {
    const meta = ST_LABELS[code] || {}
    return {
      value: code,
      label: `${code} ${meta.desc || meta.label || ''}`.trim()
    }
  })
}

export function getDefaultSt(monitor) {
  return monitor === 'gas' ? DEFAULT_ST.gas : DEFAULT_ST.water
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
