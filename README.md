# HJ212 模拟发送程序

基于 Electron + Vue 3 + Element Plus 的 HJ212 协议 TCP 模拟发送桌面工具，用于向 HJ212 服务端（如 EcoFlowDm 9014 端口）发送废水/废气监测报文并查看 ACK 响应。

## 功能

- 配置目标地址、端口、MN、PW
- 废水 / 废气监测类型切换
- 因子勾选（支持搜索、全选/反选、常用因子快捷选择）
- 废水：实时 (CN=2011) / 小时 (CN=2061) / 日 (CN=2031)
- 废气：分钟 (CN=2051) / 小时 (CN=2061) / 日 (CN=2031)
- 自定义因子值，未填写则按 `defaultDataType` 随机生成
- 预览报文、单条/批量发送、停止发送
- 实时显示发送帧与服务端 ACK

## 环境要求

- Node.js 18+
- npm 9+

## 开发

```bash
npm install
npm run build:factors   # 从 EcoFlowDm TSV 重新生成因子数据（可选）
npm run dev
```

## 打包

```bash
# 当前平台
npm run build

# 指定平台（建议在对应 OS 或 CI 上执行）
npm run build:mac
npm run build:win
npm run build:linux
```

macOS 本地打包默认跳过开发者证书签名（避免连不上 Apple 时间戳服务器导致失败）。需要正式签名 / 公证时：

```bash
MAC_SIGN=1 npm run build:mac
```

输出目录：`release/`

| 平台 | 格式 |
|------|------|
| macOS | `.dmg`（x64 + arm64） |
| Windows | NSIS 安装包（x64） |
| Linux | AppImage（x64） |

## 默认联调

- 地址：`127.0.0.1`
- 端口：`9014`
- MN：`2020010204`
- PW：`123456`

ACK 示例：

```
##0037QN=...;ST=91;CN=9014;PW=123456;MN=2020010204;Flag=8;CP=&&&&
```

## 项目结构

```
electron/          Electron 主进程与 preload
src/core/          HJ212 组帧、CRC、随机值、CP 组装
src/components/    Vue UI 组件
src/data/          因子元数据 factors.json
scripts/           因子数据构建脚本
```

## 协议说明

依据 **HJ 212—2025**《污染物自动监测监控系统数据传输技术要求》（代替 HJ 212—2017）。自 2026 年 1 月 1 日起实施。

帧格式：`##` + 4 位长度 + body + CRC16 + `\r\n`

- 废水 ST=32，废气 ST=31
- 废水实时 / 废气分钟：`{code}-Rtd={val},{code}-Flag=N`
- 小时/日报文：`Min/Avg/Max/Cou(流量类) + Flag`

当前按明文组帧模拟；2025 版新增的数据段加密与密钥管理尚未实现。

参考实现：[EcoFlowDm/scripts/hj212-send.js](../EcoFlowDm/scripts/hj212-send.js)
