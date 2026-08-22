# HJ212 Sender

面向 HJ 212 联调的桌面模拟发送工具。通过 TCP 向监测平台发送废水、废气报文，预览组帧结果并查看服务端 ACK；同时支持粘贴原始报文做解析与 CRC 校验。

[![Release](https://img.shields.io/github/v/release/Fusuccess/hj212_sender?display_name=tag)](https://github.com/Fusuccess/hj212_sender/releases/latest)
[![License](https://img.shields.io/github/license/Fusuccess/hj212_sender)](LICENSE)
[![Platform](https://img.shields.io/badge/platform-macOS%20%7C%20Windows-informational)](https://github.com/Fusuccess/hj212_sender/releases/latest)

协议依据：**HJ 212—2025**《污染物自动监测监控系统数据传输技术要求》（代替 HJ 212—2017，自 2026 年 1 月 1 日起实施）。当前按**明文组帧**模拟，2025 版数据段加密与密钥管理尚未实现。

> 本软件仅供协议联调、开发测试与技术学习。禁止用于伪造、篡改生态环境监测数据或干扰监管系统。

## 下载

从 [Releases](https://github.com/Fusuccess/hj212_sender/releases/latest) 获取安装包：

| 平台 | 文件 | 说明 |
|------|------|------|
| macOS Apple 芯片 | `HJ212-Sender-1.0.0-arm64.dmg` | M1 / M2 / M3 / M4 |
| macOS Intel | `HJ212-Sender-1.0.0.dmg` | Intel Mac |
| Windows x64 | `HJ212-Sender-Setup.1.0.0.exe` | Windows 10 / 11 |

安装包未做付费代码签名。macOS 首次打开若提示无法验证开发者：右键应用 → 打开；或执行 `xattr -cr "/Applications/HJ212模拟发送程序.app"`。Windows 若出现 SmartScreen，选择「更多信息」→「仍要运行」。

## 功能

**模拟发送**

- 配置主机、端口、MN、PW
- 水环境（ST=32）/ 大气环境（ST=31）独立工作台
- 因子勾选：搜索、全选/反选、常用因子快捷选择
- 废水：实时 CN=2011、小时 CN=2061、日 CN=2031
- 废气：分钟 CN=2051、小时 CN=2061、日 CN=2031
- 自定义因子值；未填写时按数据类型随机生成
- 报文预览、单条 / 批量发送、中途停止
- 多 MN 并发发送（支持表格导入）
- 发送日志与 ACK 实时展示

**报文解析**

- 粘贴完整帧或仅 body 段
- 解析帧头字段、CP 数据区
- 映射监测因子含义（含旧版编码如 011、B01、S02）
- CRC 校验结果提示

## 默认联调参数

| 参数 | 默认值 |
|------|--------|
| 地址 | `127.0.0.1` |
| 端口 | `9014` |
| MN | `2020010204` |
| PW | `123456` |

应答示例：

```
##0037QN=...;ST=91;CN=9014;PW=123456;MN=2020010204;Flag=8;CP=&&&&
```

## 协议要点

帧格式：`##` + 4 位长度 + body + CRC16 + `\r\n`

| 项目 | 说明 |
|------|------|
| 废水 | ST=32 |
| 废气 | ST=31 |
| 实时 / 分钟 | `{code}-Rtd={val},{code}-Flag=N` |
| 小时 / 日 | `Min` / `Avg` / `Max` / 流量类 `Cou` + `Flag` |

## 从源码运行

要求 Node.js 18+、npm 9+。

```bash
npm install
npm run dev
```

可选：从因子表重新生成 `src/data/factors.json`：

```bash
npm run build:factors
```

## 从源码打包

```bash
npm run build:mac        # Apple 芯片
npm run build:mac:x64    # Intel
npm run build:mac:all    # 上述两者
npm run build:win        # Windows NSIS
npm run build:linux      # Linux AppImage
```

产物目录：`release/`。macOS 本地打包默认跳过开发者证书签名（避免无法访问 Apple 时间戳服务器）。需要正式签名时：

```bash
MAC_SIGN=1 npm run build:mac
```

## 目录结构

```
electron/          主进程、preload
src/core/          组帧、CRC、随机值、CP 组装、解析
src/components/    界面
src/data/          因子元数据
scripts/           图标、因子数据、macOS 打包脚本
```

## 许可

[MIT License](LICENSE) © [fusuccess](https://fusuccess.top)

问题与建议请提交 [Issues](https://github.com/Fusuccess/hj212_sender/issues)。
