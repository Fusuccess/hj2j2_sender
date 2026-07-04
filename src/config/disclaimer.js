export const DISCLAIMER_STORAGE_KEY = 'hj212-disclaimer-accepted'

export const disclaimerContent = {
  title: '重要声明与使用须知',
  paragraphs: [
    '本软件（HJ212 模拟发送程序）仅供 HJ212 协议联调、开发测试及技术学习使用。',
    '严禁将本软件用于任何非法用途，包括但不限于：伪造、篡改生态环境监测数据；干扰、破坏污染源在线监控系统或监管平台正常运行；规避环保监管或协助他人实施上述行为。',
    '用户须严格遵守《中华人民共和国环境保护法》《中华人民共和国数据安全法》及相关监测数据管理规定。因违法或不当使用本软件所产生的一切法律责任与后果，均由用户自行承担，与软件作者无关。',
    '本软件按「现状」提供，作者不对因使用或无法使用本软件导致的任何直接或间接损失承担责任。'
  ],
  confirmPhrase: '我已知晓',
  inputHint: '请在下方输入「我已知晓」以确认您已阅读并理解上述声明'
}

export function isDisclaimerAccepted() {
  try {
    return localStorage.getItem(DISCLAIMER_STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

export function markDisclaimerAccepted() {
  try {
    localStorage.setItem(DISCLAIMER_STORAGE_KEY, '1')
  } catch {
    /* ignore */
  }
}
