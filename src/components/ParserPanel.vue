<template>
  <div class="parser-panel">
    <header class="page-header">
      <div class="header-main">
        <h1 class="page-title">报文解析</h1>
        <p class="page-desc">粘贴 HJ212 原始报文，解析帧头、CP 数据区及监测因子真实含义（支持废水 ST=32 / 废气 ST=31，含旧版因子编码如 011、B01、S02）</p>
      </div>
    </header>

    <div class="parser-grid">
      <section class="section-card input-section">
        <div class="section-head">
          <span class="section-icon">📝</span>
          <span>原始报文</span>
        </div>
        <el-input
          v-model="rawFrame"
          type="textarea"
          :rows="10"
          placeholder="粘贴完整 HJ212 帧，例如：&#10;##0335QN=...;ST=32;CN=2061;...;CP=&&DataTime=...;w01018-Avg=10.6,...&&ABCD&#10;&#10;也支持仅粘贴 body 段（不含 ## 长度与 CRC）"
          class="frame-input"
        />
        <div class="input-actions">
          <el-button @click="handleClear">清空</el-button>
          <el-button @click="handlePaste">粘贴</el-button>
          <el-button type="primary" :loading="parsing" @click="handleParse">解析</el-button>
        </div>
        <p v-if="error" class="parse-error">{{ error }}</p>
      </section>

      <section class="result-section">
        <template v-if="result">
          <div class="section-card">
            <div class="section-head">
              <span class="section-icon">📋</span>
              <span>帧头信息</span>
              <el-tag v-if="result.crc.checked" :type="result.crc.valid ? 'success' : 'danger'" size="small">
                CRC {{ result.crc.valid ? '校验通过' : '校验失败' }}
              </el-tag>
            </div>
            <div class="info-grid">
              <div class="info-item">
                <span class="info-label">监测类型</span>
                <span class="info-value">
                  <el-tag :type="result.header.monitorType === 'water' ? 'primary' : 'warning'" size="small">
                    {{ result.header.stLabel }}
                  </el-tag>
                  <span class="info-sub">{{ result.header.stDesc }} · ST={{ result.header.st }}</span>
                </span>
              </div>
              <div class="info-item">
                <span class="info-label">命令编码</span>
                <span class="info-value">
                  <strong>{{ result.header.cnPeriod }}</strong>
                  <span class="info-sub">CN={{ result.header.cn }} · {{ result.header.cnDesc }}</span>
                </span>
              </div>
              <div class="info-item">
                <span class="info-label">设备 MN</span>
                <span class="info-value mono">{{ result.header.mn }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">DataTime</span>
                <span class="info-value">{{ result.header.dataTimeFormatted }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">QN</span>
                <span class="info-value mono">{{ result.header.qn }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">PW / Flag</span>
                <span class="info-value">{{ result.header.pw }} / {{ result.header.flag }}</span>
              </div>
              <div v-if="result.crc.checked" class="info-item full">
                <span class="info-label">CRC16</span>
                <span class="info-value mono">
                  帧内 {{ result.crc.actual }} · 计算 {{ result.crc.expected }}
                </span>
              </div>
              <div v-if="result.crc.checked && result.crc.declaredLen != null" class="info-item full">
                <span class="info-label">Body 长度</span>
                <span class="info-value">
                  声明 {{ result.crc.declaredLen }} 字节 · 实际截取 {{ result.crc.bodyBytes }} 字节
                  <span
                    v-if="result.crc.declaredLen !== result.crc.bodyBytes"
                    class="len-mismatch"
                  >（不一致）</span>
                </span>
              </div>
            </div>

            <div
              v-if="result.crc.checked && !result.crc.valid && result.crc.reasons.length"
              class="crc-reason-box"
            >
              <p class="crc-reason-title">CRC 校验失败原因</p>
              <ul class="crc-reason-list">
                <li v-for="(reason, index) in result.crc.reasons" :key="index">{{ reason }}</li>
              </ul>
              <p class="crc-reason-note">内容解析不依赖 CRC，上述问题不影响因子与帧头展示，但整帧完整性无法保证。</p>
            </div>
          </div>

          <div v-if="result.ack" class="section-card ack-card">
            <div class="section-head">
              <span class="section-icon">✅</span>
              <span>平台应答</span>
            </div>
            <p v-if="result.ack.empty" class="ack-empty">空 CP 应答（通常表示接收成功）</p>
            <div v-else class="info-grid">
              <div v-if="result.ack.qnRtn != null" class="info-item">
                <span class="info-label">QnRtn</span>
                <span class="info-value">{{ result.ack.qnRtnLabel }} ({{ result.ack.qnRtn }})</span>
              </div>
              <div v-if="result.ack.exeRtn != null" class="info-item">
                <span class="info-label">ExeRtn</span>
                <span class="info-value">{{ result.ack.exeRtnLabel }} ({{ result.ack.exeRtn }})</span>
              </div>
            </div>
          </div>

          <div class="section-card factor-result-card">
            <div class="section-head">
              <span class="section-icon">📊</span>
              <span>监测因子</span>
              <span class="section-extra">
                共 {{ result.factorCount }} 项
                <template v-if="result.unknownCount > 0"> · {{ result.unknownCount }} 项未识别</template>
              </span>
            </div>

            <el-empty v-if="result.factors.length === 0" description="未解析到监测因子" />

            <el-table v-else :data="flatFactorRows" border stripe size="small" max-height="420">
              <el-table-column prop="originalCode" label="报文编码" width="88" />
              <el-table-column label="标准编码" width="96">
                <template #default="{ row }">
                  <span v-if="row.legacy" class="mono">{{ row.code }}</span>
                  <span v-else class="text-muted">-</span>
                </template>
              </el-table-column>
              <el-table-column prop="name" label="名称" min-width="110" show-overflow-tooltip />
              <el-table-column prop="monitorType" label="类型" width="64" />
              <el-table-column prop="statLabel" label="数据项" width="88" />
              <el-table-column label="值" min-width="100">
                <template #default="{ row }">
                  <span :class="{ 'flag-over': row.stat === 'Flag' && row.value === 'S' }">
                    {{ row.valueLabel }}
                  </span>
                </template>
              </el-table-column>
              <el-table-column prop="unit" label="单位" width="88" />
              <el-table-column label="状态" width="88">
                <template #default="{ row }">
                  <el-tag v-if="row.legacy && row.known" type="info" size="small">旧版</el-tag>
                  <el-tag v-else-if="!row.known" type="warning" size="small">未知</el-tag>
                  <el-tag v-else type="success" size="small" effect="plain">已识别</el-tag>
                </template>
              </el-table-column>
            </el-table>
          </div>

          <div class="section-card">
            <div class="section-head">
              <span class="section-icon">🔍</span>
              <span>CP 原文</span>
            </div>
            <pre class="cp-raw">{{ result.cp }}</pre>
          </div>
        </template>

        <div v-else class="section-card empty-result">
          <el-empty description="输入报文后点击「解析」查看结果" />
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { parseFrame } from '../core/parser.js'

const rawFrame = ref('')
const result = ref(null)
const error = ref('')
const parsing = ref(false)

const flatFactorRows = computed(() => {
  if (!result.value) return []
  const rows = []
  for (const factor of result.value.factors) {
    for (const dv of factor.displayValues) {
      rows.push({
        code: factor.code,
        originalCode: factor.originalCode || factor.code,
        legacy: factor.legacy,
        name: factor.name,
        monitorType: factor.monitorType,
        unit: factor.unit,
        known: factor.known,
        stat: dv.stat,
        statLabel: dv.statLabel,
        value: dv.value,
        valueLabel: dv.valueLabel
      })
    }
  }
  return rows
})

function handleParse() {
  error.value = ''
  result.value = null
  if (!rawFrame.value.trim()) {
    ElMessage.warning('请先输入或粘贴报文')
    return
  }
  parsing.value = true
  try {
    result.value = parseFrame(rawFrame.value)
    ElMessage.success(`解析完成，共 ${result.value.factorCount} 个因子`)
  } catch (e) {
    error.value = e.message || '解析失败'
    ElMessage.error(error.value)
  } finally {
    parsing.value = false
  }
}

function handleClear() {
  rawFrame.value = ''
  result.value = null
  error.value = ''
}

async function handlePaste() {
  try {
    const text = await navigator.clipboard.readText()
    if (text) {
      rawFrame.value = text.trim()
      ElMessage.success('已从剪贴板粘贴')
    }
  } catch {
    ElMessage.error('无法读取剪贴板')
  }
}
</script>

<style scoped>
.parser-panel {
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.page-header {
  padding: 24px 28px 20px;
  background: var(--app-surface);
  border-bottom: 1px solid var(--app-border);
  flex-shrink: 0;
}

.page-title {
  margin: 0 0 6px;
  font-size: 22px;
  font-weight: 600;
  color: var(--app-text);
}

.page-desc {
  margin: 0;
  font-size: 13px;
  color: var(--app-text-muted);
}

.parser-grid {
  flex: 1;
  display: grid;
  grid-template-columns: 400px 1fr;
  gap: 20px;
  padding: 20px 24px 24px;
  overflow: hidden;
  min-height: 0;
}

.input-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow-y: auto;
}

.result-section {
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.section-card {
  background: var(--app-surface);
  border-radius: 12px;
  border: 1px solid var(--app-border);
  box-shadow: var(--app-shadow);
  padding: 18px 20px;
}

.section-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
  font-size: 14px;
  font-weight: 600;
  color: var(--app-text-secondary);
}

.section-icon {
  font-size: 16px;
}

.section-extra {
  margin-left: auto;
  font-size: 12px;
  font-weight: 400;
  color: var(--app-text-muted);
}

.frame-input :deep(textarea) {
  font-family: 'Menlo', 'Consolas', monospace;
  font-size: 12px;
}

.input-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.parse-error {
  margin: 0;
  font-size: 13px;
  color: #ef4444;
}

.info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px 20px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.info-item.full {
  grid-column: 1 / -1;
}

.info-label {
  font-size: 12px;
  color: var(--app-text-muted);
}

.info-value {
  font-size: 14px;
  color: var(--app-text);
}

.info-value.mono {
  font-family: 'Menlo', 'Consolas', monospace;
  font-size: 13px;
  word-break: break-all;
}

.info-sub {
  margin-left: 6px;
  font-size: 12px;
  color: var(--app-text-muted);
  font-weight: 400;
}

.cp-raw {
  margin: 0;
  padding: 12px;
  border-radius: 8px;
  background: var(--log-bg);
  color: var(--log-text);
  font-family: 'Menlo', 'Consolas', monospace;
  font-size: 12px;
  white-space: pre-wrap;
  word-break: break-all;
  line-height: 1.5;
  max-height: 160px;
  overflow-y: auto;
}

.empty-result {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 280px;
}

.flag-over {
  color: #ef4444;
  font-weight: 600;
}

.mono {
  font-family: 'Menlo', 'Consolas', monospace;
  font-size: 12px;
}

.text-muted {
  color: var(--app-text-muted);
}

.ack-empty {
  margin: 0;
  font-size: 13px;
  color: var(--app-text-muted);
}

.len-mismatch {
  margin-left: 4px;
  color: #ef4444;
  font-size: 12px;
}

.crc-reason-box {
  margin-top: 14px;
  padding: 12px 14px;
  border-radius: 8px;
  background: #fef2f2;
  border: 1px solid #fecaca;
}

.crc-reason-title {
  margin: 0 0 8px;
  font-size: 13px;
  font-weight: 600;
  color: #b91c1c;
}

.crc-reason-list {
  margin: 0;
  padding-left: 18px;
  font-size: 13px;
  color: #991b1b;
  line-height: 1.6;
}

.crc-reason-note {
  margin: 10px 0 0;
  font-size: 12px;
  color: #b45309;
  line-height: 1.5;
}
</style>
