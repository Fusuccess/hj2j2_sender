<template>
  <div class="simulator-panel">
    <header class="page-header">
      <div class="header-main">
        <h1 class="page-title">{{ pageTitle }}</h1>
        <p class="page-desc">{{ pageDesc }}</p>
      </div>
      <div class="header-tags">
        <el-tag effect="dark" type="info">ST={{ form.st }}</el-tag>
        <el-tag effect="plain" type="success">TCP</el-tag>
      </div>
    </header>

    <div class="panel-grid">
      <aside class="config-column">
        <div class="section-card">
          <div class="section-head">
            <span class="section-icon">⚙</span>
            <span>连接配置</span>
          </div>
          <ConnectionForm
            :model="form"
            :monitor="monitor"
            :testing="testing"
            :test-status="testStatus"
            :hide-mn="form.sendMode === 'concurrent'"
            :hide-st="form.sendMode === 'raw'"
            @test="handleTestConnection"
          />
        </div>

        <div class="section-card">
          <div class="section-head">
            <span class="section-icon">📡</span>
            <span>报文与发送</span>
          </div>
          <MessageSendPanel
            :model="form"
            :monitor="monitor"
            :sending="sending"
            :can-send="canSend"
            @preview="handlePreview"
            @send="handleSend"
            @stop="handleStop"
          />
        </div>
      </aside>

      <div class="content-column" :class="{ 'concurrent-layout': form.sendMode === 'concurrent' }">
        <template v-if="form.sendMode === 'concurrent'">
          <div class="section-card concurrent-mn-card">
            <div class="section-head">
              <span class="section-icon">🔀</span>
              <span>MN 列表</span>
            </div>
            <ConcurrentMnPanel v-model:list="form.concurrentMnList" :monitor="monitor" />
          </div>
          <div class="section-card factor-card">
            <div class="section-head">
              <span class="section-icon">📊</span>
              <span>监测因子（统一）</span>
              <span class="section-extra">{{ selectedCodes.length }} 项已选</span>
            </div>
            <FactorSelector
              :factors="currentFactors"
              :monitor="monitor"
              v-model:selected-codes="selectedCodes"
              v-model:code-mode="form.factorCodeMode"
              :custom-values="customValues"
            />
          </div>
        </template>

        <div v-else-if="form.sendMode === 'factor'" class="section-card factor-card">
          <div class="section-head">
            <span class="section-icon">📊</span>
            <span>监测因子</span>
            <span class="section-extra">{{ selectedCodes.length }} 项已选</span>
          </div>
          <FactorSelector
            :factors="currentFactors"
            :monitor="monitor"
            v-model:selected-codes="selectedCodes"
            v-model:code-mode="form.factorCodeMode"
            :custom-values="customValues"
          />
        </div>

        <div v-else class="section-card raw-card">
          <div class="section-head">
            <span class="section-icon">📝</span>
            <span>报文原文</span>
          </div>
          <RawFramePanel v-model="form.rawText" />
        </div>

        <div class="section-card log-card">
          <LogPanel :logs="logs" @clear="logs = []" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import ConnectionForm from './ConnectionForm.vue'
import MessageSendPanel from './MessageSendPanel.vue'
import FactorSelector from './FactorSelector.vue'
import ConcurrentMnPanel from './ConcurrentMnPanel.vue'
import RawFramePanel from './RawFramePanel.vue'
import LogPanel from './LogPanel.vue'
import factorData from '../data/factors.json'
import { getDefaultSt } from '../data/protocolLabels.js'

const props = defineProps({
  monitor: { type: String, required: true },
  active: { type: Boolean, default: true }
})

const defaults = {
  water: {
    factors: [...factorData.defaultWater],
    title: '水环境类监测设备模拟',
    desc: '模拟水环境监测设备，上传实时/小时/日数据，可选择 ST 系统编码',
    st: getDefaultSt('water')
  },
  gas: {
    factors: [...factorData.defaultGas],
    title: '大气环境类监测设备模拟',
    desc: '模拟大气环境监测设备，上传分钟/小时/日数据，可选择 ST 系统编码',
    st: getDefaultSt('gas')
  }
}

const meta = computed(() => defaults[props.monitor] || defaults.water)
const pageTitle = computed(() => meta.value.title)
const pageDesc = computed(() => meta.value.desc)

const form = reactive({
  host: '127.0.0.1',
  port: 9014,
  mn: '',
  pw: '123456',
  st: meta.value.st,
  monitor: props.monitor,
  sendMode: 'factor',
  factorCodeMode: 'standard',
  rawText: '',
  period: 'hour',
  count: 1,
  intervalMs: 1000,
  timeoutMs: 5000,
  simulateLatency: false,
  latencyMs: 1000,
  latencyMode: 'beforeSend',
  concurrentMnList: [
    { id: 'default-1', enabled: true, mn: '', period: 'hour' }
  ],
  concurrentRunMode: 'count',
  concurrentRoundCount: 10,
  concurrentDurationSec: 60,
  dataTime: ''
})

const selectedCodes = ref([...meta.value.factors])
const customValues = reactive({})
const logs = ref([])
const sending = ref(false)
const testing = ref(false)
const testStatus = ref('')
const MAX_LOGS = 400
const LOG_FLUSH_MS = 120
let removeLogListener = null
let logQueue = []
let logFlushTimer = null

const currentFactors = computed(() =>
  props.monitor === 'gas' ? factorData.gas : factorData.water
)

const canSend = computed(() => {
  if (form.sendMode === 'raw') {
    return form.rawText.trim().length > 0
  }
  if (form.sendMode === 'concurrent') {
    const enabledMn = form.concurrentMnList.some(
      item => item.enabled && String(item.mn || '').trim()
    )
    return enabledMn && selectedCodes.value.length > 0
  }
  return selectedCodes.value.length > 0
})

function buildConnectionConfig() {
  return {
    host: form.host,
    port: form.port,
    timeoutMs: form.timeoutMs,
    intervalMs: form.intervalMs,
    count: form.count,
    simulateLatency: form.simulateLatency,
    latencyMs: form.latencyMs,
    latencyMode: form.latencyMode
  }
}

function buildFactorsConfig() {
  const factorMap = new Map(currentFactors.value.map(f => [f.code, f]))
  return selectedCodes.value.map(code => factorMap.get(code)).filter(Boolean)
}

function buildConfig() {
  const factors = buildFactorsConfig()

  const config = {
    host: form.host,
    port: form.port,
    mn: form.mn,
    pw: form.pw,
    st: form.st,
    monitor: props.monitor,
    period: form.period,
    count: form.count,
    intervalMs: form.intervalMs,
    timeoutMs: form.timeoutMs,
    factors,
    customValues: { ...customValues },
    factorCodeMode: form.factorCodeMode,
    simulateLatency: form.simulateLatency,
    latencyMs: form.latencyMs,
    latencyMode: form.latencyMode
  }
  if (form.dataTime) config.dataTime = form.dataTime
  return config
}

function buildConcurrentConfig() {
  return {
    ...buildConnectionConfig(),
    pw: form.pw,
    st: form.st,
    monitor: props.monitor,
    factors: buildFactorsConfig(),
    customValues: { ...customValues },
    factorCodeMode: form.factorCodeMode,
    concurrentMnList: form.concurrentMnList.map(item => ({ ...item })),
    concurrentRunMode: form.concurrentRunMode,
    concurrentRoundCount: form.concurrentRoundCount,
    concurrentDurationSec: form.concurrentDurationSec
  }
}

function buildRawConfig() {
  return {
    ...buildConnectionConfig(),
    sendMode: 'raw',
    rawText: form.rawText
  }
}

function trimLogs() {
  if (logs.value.length > MAX_LOGS) {
    logs.value.splice(0, logs.value.length - MAX_LOGS)
  }
}

function flushLogQueue() {
  logFlushTimer = null
  if (logQueue.length === 0) return
  const batch = logQueue.splice(0)
  logs.value.push(...batch)
  trimLogs()
}

function pushLog(entry) {
  logQueue.push(entry)
  if (!logFlushTimer) {
    logFlushTimer = setTimeout(flushLogQueue, LOG_FLUSH_MS)
  }
}

function pushLogsImmediate(entries) {
  logs.value.push(...entries)
  trimLogs()
}

async function handlePreview() {
  if (form.sendMode === 'concurrent') {
    if (!canSend.value) {
      ElMessage.warning('请配置 MN 列表并选择监测因子')
      return
    }
    try {
      const config = buildConcurrentConfig()
      const result = await window.hj212.previewConcurrent(config)
      for (const item of result.payloads) {
        pushLog({
          type: 'preview',
          time: new Date().toISOString(),
          frame: item.frame.trim(),
          mn: item.mn,
          index: item.index + 1,
          total: result.payloads.length
        })
      }
      ElMessage.success(`已预览第 1 轮 ${result.payloads.length} 个 MN 报文`)
    } catch (error) {
      ElMessage.error(error.message || '预览失败')
    }
    return
  }

  if (form.sendMode === 'raw') {
    if (!form.rawText.trim()) {
      ElMessage.warning('请填写报文原文')
      return
    }
    try {
      const config = buildRawConfig()
      const result = await window.hj212.previewRawFrame(config)
      for (const item of result.payloads) {
        pushLog({
          type: 'preview',
          time: new Date().toISOString(),
          frame: item.frame.trim(),
          index: item.index + 1,
          total: result.payloads.length
        })
      }
      ElMessage.success(`已预览 ${result.payloads.length} 条报文`)
    } catch (error) {
      ElMessage.error(error.message || '预览失败')
    }
    return
  }

  if (!form.mn.trim()) {
    ElMessage.warning('请填写设备 MN')
    return
  }
  if (selectedCodes.value.length === 0) {
    ElMessage.warning('请至少选择一个监测因子')
    return
  }
  try {
    const config = buildConfig()
    const result = await window.hj212.previewFrame(config)
    if (result.batch) {
      for (const item of result.payloads) {
        pushLog({
          type: 'preview',
          time: new Date().toISOString(),
          frame: item.frame.trim(),
          index: item.index + 1,
          total: config.count
        })
      }
      const times = result.payloads.map(item => item.dataTime).join(' → ')
      ElMessage.success(`已预览 ${config.count} 条报文，DataTime：${times}`)
    } else {
      pushLog({ type: 'preview', time: new Date().toISOString(), frame: result.frame.trim() })
      ElMessage.success('报文预览已生成')
    }
  } catch (error) {
    ElMessage.error(error.message || '预览失败')
  }
}

async function handleSend() {
  if (form.sendMode === 'concurrent') {
    if (!canSend.value) {
      ElMessage.warning('请配置 MN 列表并选择监测因子')
      return
    }
    sending.value = true
    try {
      const config = buildConcurrentConfig()
      const result = await window.hj212.sendConcurrent(config)
      const stats = result.stats || {
        success: result.results.filter(r => r.success).length,
        total: result.results.length
      }
      ElMessage.success(
        `并发发送完成：成功 ${stats.success}/${stats.total}，共 ${result.rounds} 轮` +
          (result.cancelled ? '（已停止）' : '')
      )
    } catch (error) {
      ElMessage.error(error.message || '发送失败')
    } finally {
      sending.value = false
    }
    return
  }

  if (form.sendMode === 'raw') {
    if (!form.rawText.trim()) {
      ElMessage.warning('请填写报文原文')
      return
    }
    sending.value = true
    try {
      const config = buildRawConfig()
      const result = await window.hj212.sendRawBatch(config)
      const ok = result.results.filter(r => r.success).length
      ElMessage.success(`发送完成：成功 ${ok}/${result.results.length}`)
    } catch (error) {
      ElMessage.error(error.message || '发送失败')
    } finally {
      sending.value = false
    }
    return
  }

  if (!form.mn.trim()) {
    ElMessage.warning('请填写设备 MN')
    return
  }
  if (selectedCodes.value.length === 0) {
    ElMessage.warning('请至少选择一个监测因子')
    return
  }
  sending.value = true
  try {
    const config = buildConfig()
    if (Number(config.count) <= 1) {
      await window.hj212.sendFrame(config)
      ElMessage.success('发送完成')
    } else {
      const result = await window.hj212.sendBatch(config)
      const ok = result.results.filter(r => r.success).length
      ElMessage.success(`批量发送完成：成功 ${ok}/${result.results.length}`)
    }
  } catch (error) {
    ElMessage.error(error.message || '发送失败')
  } finally {
    sending.value = false
  }
}

async function handleTestConnection() {
  testing.value = true
  testStatus.value = ''
  try {
    const result = await window.hj212.testConnection({
      host: form.host,
      port: form.port,
      timeoutMs: form.timeoutMs
    })
    testStatus.value = result.success ? 'success' : 'fail'
    if (result.success) ElMessage.success(result.message)
    else ElMessage.error(result.error || '连接失败')
  } catch (error) {
    testStatus.value = 'fail'
    ElMessage.error(error.message || '连接测试失败')
  } finally {
    testing.value = false
  }
}

async function handleStop() {
  await window.hj212.cancelSend()
  sending.value = false
  ElMessage.info('已请求停止发送')
}

function handlePageExit() {
  if (sending.value && window.hj212?.cancelSend) {
    window.hj212.cancelSend()
  }
}

onMounted(() => {
  if (window.hj212?.onLog) {
    removeLogListener = window.hj212.onLog(entry => {
      if (props.active) pushLog(entry)
    })
  }
  window.addEventListener('beforeunload', handlePageExit)
})

onUnmounted(() => {
  window.removeEventListener('beforeunload', handlePageExit)
  handlePageExit()
  if (removeLogListener) removeLogListener()
  if (logFlushTimer) {
    clearTimeout(logFlushTimer)
    flushLogQueue()
  }
})
</script>

<style scoped>
.simulator-panel {
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 24px 28px 20px;
  background: var(--app-surface);
  border-bottom: 1px solid var(--app-border);
  flex-shrink: 0;
  transition: background-color 0.25s ease, border-color 0.25s ease;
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

.header-tags {
  display: flex;
  gap: 8px;
  padding-top: 4px;
}

.panel-grid {
  flex: 1;
  display: grid;
  grid-template-columns: minmax(280px, 300px) minmax(0, 1fr);
  gap: 16px;
  padding: 16px 24px 20px;
  overflow: hidden;
  min-height: 0;
}

.config-column {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 0;
  overflow-y: auto;
}

.content-column {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 0;
  min-width: 0;
  overflow: hidden;
}

.section-card {
  background: var(--app-surface);
  border-radius: 12px;
  border: 1px solid var(--app-border);
  box-shadow: var(--app-shadow);
  padding: 20px 22px;
  transition: background-color 0.25s ease, border-color 0.25s ease;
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

.concurrent-mn-card {
  flex-shrink: 0;
}

.concurrent-layout {
  overflow-y: auto;
}

.concurrent-layout .factor-card {
  flex: 1;
  min-height: 280px;
}

.factor-card {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.factor-card :deep(.factor-selector) {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.raw-card {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.raw-card :deep(.raw-frame-panel) {
  flex: 1;
  min-height: 0;
}

.log-card {
  height: 220px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  padding-bottom: 12px;
  overflow: hidden;
}

.log-card :deep(.log-panel) {
  flex: 1;
  min-height: 0;
}
</style>
