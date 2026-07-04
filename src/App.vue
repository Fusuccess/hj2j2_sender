<template>
  <div class="app-root">
    <el-container class="layout">
      <el-aside width="320px" class="aside">
        <h2 class="title">HJ212 模拟发送</h2>
        <ConnectionForm
          :model="form"
          :testing="testing"
          :test-status="testStatus"
          @test="handleTestConnection"
        />
        <el-divider />
        <MonitorTypeSelect :model="form" @change="onMonitorChange" />
        <PeriodSelector :model="form" :monitor="form.monitor" />
        <el-divider />
        <SendControls
          :model="form"
          :sending="sending"
          :can-send="selectedCodes.length > 0"
          @preview="handlePreview"
          @send="handleSend"
          @stop="handleStop"
        />
      </el-aside>

      <el-main class="main">
        <el-card shadow="never" class="factor-card">
          <template #header>
            <span>监测因子</span>
          </template>
          <FactorSelector
            :factors="currentFactors"
            :monitor="form.monitor"
            v-model:selected-codes="selectedCodes"
            :custom-values="customValues"
          />
        </el-card>

        <el-card shadow="never" class="log-card">
          <LogPanel :logs="logs" @clear="logs = []" />
        </el-card>
      </el-main>
    </el-container>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import ConnectionForm from './components/ConnectionForm.vue'
import MonitorTypeSelect from './components/MonitorTypeSelect.vue'
import PeriodSelector from './components/PeriodSelector.vue'
import SendControls from './components/SendControls.vue'
import FactorSelector from './components/FactorSelector.vue'
import LogPanel from './components/LogPanel.vue'
import factorData from './data/factors.json'

const form = reactive({
  host: '127.0.0.1',
  port: 9014,
  mn: '2020010204',
  pw: '123456',
  monitor: 'water',
  period: 'hour',
  count: 1,
  intervalMs: 1000,
  timeoutMs: 5000,
  dataTime: ''
})

const selectedCodes = ref([...factorData.defaultWater])
const customValues = reactive({})
const logs = ref([])
const sending = ref(false)
const testing = ref(false)
const testStatus = ref('')
let removeLogListener = null

const currentFactors = computed(() =>
  form.monitor === 'gas' ? factorData.gas : factorData.water
)

function onMonitorChange() {
  selectedCodes.value =
    form.monitor === 'gas'
      ? [...factorData.defaultGas]
      : [...factorData.defaultWater]
}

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
    monitor: form.monitor,
    period: form.period,
    count: form.count,
    intervalMs: form.intervalMs,
    timeoutMs: form.timeoutMs,
    factors,
    customValues: { ...customValues }
  }
  if (form.dataTime) {
    config.dataTime = form.dataTime
  }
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
    pushLog({
      type: 'preview',
      time: new Date().toISOString(),
      frame: result.frame.trim()
    })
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
    if (result.success) {
      ElMessage.success(result.message)
    } else {
      ElMessage.error(result.error || '连接失败')
    }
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

watch(() => form.monitor, () => {
  Object.keys(customValues).forEach(k => delete customValues[k])
})
</script>

<style>
html, body, #app {
  margin: 0;
  height: 100%;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}
</style>

<style scoped>
.app-root {
  height: 100vh;
  background: #f5f7fa;
}
.layout {
  height: 100%;
}
.aside {
  background: #fff;
  border-right: 1px solid #e4e7ed;
  padding: 16px;
  overflow-y: auto;
}
.title {
  margin: 0 0 16px;
  font-size: 18px;
  color: #303133;
}
.main {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px;
  overflow: hidden;
}
.factor-card {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.factor-card :deep(.el-card__body) {
  flex: 1;
  min-height: 0;
}
.log-card {
  height: 280px;
  flex-shrink: 0;
}
.log-card :deep(.el-card__body) {
  height: calc(100% - 20px);
}
</style>
