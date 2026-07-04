<template>
  <div class="simulator-panel">
    <header class="page-header">
      <div class="header-main">
        <h1 class="page-title">{{ pageTitle }}</h1>
        <p class="page-desc">{{ pageDesc }}</p>
      </div>
      <div class="header-tags">
        <el-tag effect="dark" type="info">ST={{ stCode }}</el-tag>
        <el-tag effect="plain" type="success">TCP</el-tag>
      </div>
    </header>

    <div class="panel-grid">
      <section class="panel-section config-section">
        <div class="section-card">
          <div class="section-head">
            <span class="section-icon">⚙</span>
            <span>连接配置</span>
          </div>
          <ConnectionForm
            :model="form"
            :testing="testing"
            :test-status="testStatus"
            @test="handleTestConnection"
          />
        </div>

        <div class="section-card">
          <div class="section-head">
            <span class="section-icon">📡</span>
            <span>报文与发送</span>
          </div>
          <PeriodSelector :model="form" :monitor="monitor" />
          <SendControls
            :model="form"
            :sending="sending"
            :can-send="selectedCodes.length > 0"
            @preview="handlePreview"
            @send="handleSend"
            @stop="handleStop"
          />
        </div>
      </section>

      <section class="panel-section data-section">
        <div class="section-card factor-card">
          <div class="section-head">
            <span class="section-icon">📊</span>
            <span>监测因子</span>
            <span class="section-extra">{{ selectedCodes.length }} 项已选</span>
          </div>
          <FactorSelector
            :factors="currentFactors"
            :monitor="monitor"
            v-model:selected-codes="selectedCodes"
            :custom-values="customValues"
          />
        </div>

        <div class="section-card log-card">
          <LogPanel :logs="logs" @clear="logs = []" />
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import ConnectionForm from './ConnectionForm.vue'
import PeriodSelector from './PeriodSelector.vue'
import SendControls from './SendControls.vue'
import FactorSelector from './FactorSelector.vue'
import LogPanel from './LogPanel.vue'
import factorData from '../data/factors.json'

const props = defineProps({
  monitor: { type: String, required: true }
})

const defaults = {
  water: {
    mn: '2020010204',
    factors: [...factorData.defaultWater],
    title: '废水监测设备模拟',
    desc: '模拟水污染源在线监测设备，上传实时/小时/日数据（ST=32）',
    st: '32'
  },
  gas: {
    mn: 'XTHB2024103101',
    factors: [...factorData.defaultGas],
    title: '废气监测设备模拟',
    desc: '模拟废气污染源在线监测设备，上传分钟/小时/日数据（ST=31）',
    st: '31'
  }
}

const meta = computed(() => defaults[props.monitor] || defaults.water)
const pageTitle = computed(() => meta.value.title)
const pageDesc = computed(() => meta.value.desc)
const stCode = computed(() => meta.value.st)

const form = reactive({
  host: '127.0.0.1',
  port: 9014,
  mn: meta.value.mn,
  pw: '123456',
  monitor: props.monitor,
  period: 'hour',
  count: 1,
  intervalMs: 1000,
  timeoutMs: 5000,
  dataTime: ''
})

const selectedCodes = ref([...meta.value.factors])
const customValues = reactive({})
const logs = ref([])
const sending = ref(false)
const testing = ref(false)
const testStatus = ref('')
let removeLogListener = null

const currentFactors = computed(() =>
  props.monitor === 'gas' ? factorData.gas : factorData.water
)

function buildConfig() {
  const factorMap = new Map(currentFactors.value.map(f => [f.code, f]))
  const factors = selectedCodes.value
    .map(code => factorMap.get(code))
    .filter(Boolean)

  const config = {
    host: form.host,
    port: form.port,
    mn: form.mn,
    pw: form.pw,
    monitor: props.monitor,
    period: form.period,
    count: form.count,
    intervalMs: form.intervalMs,
    timeoutMs: form.timeoutMs,
    factors,
    customValues: { ...customValues }
  }
  if (form.dataTime) config.dataTime = form.dataTime
  return config
}

function pushLog(entry) {
  logs.value.push(entry)
}

async function handlePreview() {
  if (selectedCodes.value.length === 0) {
    ElMessage.warning('请至少选择一个监测因子')
    return
  }
  try {
    const result = await window.hj212.previewFrame(buildConfig())
    pushLog({ type: 'preview', time: new Date().toISOString(), frame: result.frame.trim() })
    ElMessage.success('报文预览已生成')
  } catch (error) {
    ElMessage.error(error.message || '预览失败')
  }
}

async function handleSend() {
  if (selectedCodes.value.length === 0) {
    ElMessage.warning('请至少选择一个监测因子')
    return
  }
  sending.value = true
  try {
    const config = buildConfig()
    if (config.count <= 1) {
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

onMounted(() => {
  if (window.hj212?.onLog) {
    removeLogListener = window.hj212.onLog(entry => pushLog(entry))
  }
})

onUnmounted(() => {
  if (removeLogListener) removeLogListener()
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
  background: #fff;
  border-bottom: 1px solid #e8ecf1;
  flex-shrink: 0;
}

.page-title {
  margin: 0 0 6px;
  font-size: 22px;
  font-weight: 600;
  color: #1e293b;
}

.page-desc {
  margin: 0;
  font-size: 13px;
  color: #64748b;
}

.header-tags {
  display: flex;
  gap: 8px;
  padding-top: 4px;
}

.panel-grid {
  flex: 1;
  display: grid;
  grid-template-columns: 340px 1fr;
  gap: 16px;
  padding: 16px 20px 20px;
  overflow: hidden;
  min-height: 0;
}

.panel-section {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 0;
  overflow: hidden;
}

.config-section {
  overflow-y: auto;
}

.data-section {
  min-width: 0;
}

.section-card {
  background: #fff;
  border-radius: 12px;
  border: 1px solid #e8ecf1;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
  padding: 16px 18px;
}

.section-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
  font-size: 14px;
  font-weight: 600;
  color: #334155;
}

.section-icon {
  font-size: 16px;
}

.section-extra {
  margin-left: auto;
  font-size: 12px;
  font-weight: 400;
  color: #94a3b8;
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
}

.log-card {
  height: 260px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  padding-bottom: 12px;
}

.log-card :deep(.log-panel) {
  flex: 1;
  min-height: 0;
}
</style>
