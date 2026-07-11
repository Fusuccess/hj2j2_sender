<template>
  <div class="log-panel">
    <div class="header">
      <span>发送日志</span>
      <el-button size="small" text type="primary" @click="emit('clear')">清空</el-button>
    </div>
    <div class="logs" ref="logsRef">
      <div v-if="logs.length === 0" class="empty">暂无日志，点击预览或发送后显示</div>
      <div
        v-for="(item, idx) in logs"
        :key="idx"
        class="log-item"
        :class="item.type"
      >
        <div class="meta">
          <span class="time">{{ formatTime(item.time) }}</span>
          <el-tag size="small" :type="tagType(item.type)">{{ typeLabel(item.type) }}</el-tag>
          <span v-if="item.mn" class="mn-tag">{{ item.mn }}</span>
          <span v-if="item.round" class="round-tag">第{{ item.round }}轮</span>
          <span v-if="item.index" class="index">{{ item.index }}/{{ item.total }}</span>
        </div>
        <pre v-if="item.frame" class="content">{{ item.frame }}</pre>
        <pre v-if="item.ack" class="content ack">{{ item.ack }}</pre>
        <pre v-if="item.error" class="content error-text">{{ item.error }}</pre>
        <pre v-if="item.message" class="content">{{ item.message }}</pre>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue'

const props = defineProps({
  logs: { type: Array, default: () => [] }
})
const emit = defineEmits(['clear'])
const logsRef = ref(null)

function formatTime(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  return d.toLocaleTimeString('zh-CN', { hour12: false }) + '.' + String(d.getMilliseconds()).padStart(3, '0')
}

function typeLabel(type) {
  const map = { send: '发送', ack: 'ACK', error: '错误', info: '信息', preview: '预览', test: '连接测试', latency: '延迟模拟' }
  return map[type] || type
}

function tagType(type) {
  const map = { send: 'info', ack: 'success', error: 'danger', info: 'warning', preview: '', test: 'success', latency: 'warning' }
  return map[type] || 'info'
}

watch(
  () => props.logs.length,
  () => {
    requestAnimationFrame(async () => {
      await nextTick()
      if (logsRef.value) {
        logsRef.value.scrollTop = logsRef.value.scrollHeight
      }
    })
  }
)
</script>

<style scoped>
.log-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 200px;
}
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  font-weight: 600;
  color: var(--app-text);
}
.logs {
  flex: 1;
  overflow-y: auto;
  background: var(--log-bg);
  border-radius: 8px;
  padding: 10px 12px;
  border: 1px solid var(--log-border);
}
.empty {
  color: var(--log-meta);
  text-align: center;
  padding: 24px;
}
.log-item {
  margin-bottom: 12px;
  border-left: 3px solid var(--accent);
  padding-left: 8px;
}
.log-item.ack { border-left-color: #67c23a; }
.log-item.error { border-left-color: #f56c6c; }
.log-item.preview { border-left-color: #e6a23c; }
.log-item.test { border-left-color: #67c23a; }
.log-item.latency { border-left-color: #e6a23c; }
.meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}
.time { color: var(--log-meta); font-size: 12px; }
.index { color: var(--log-meta); font-size: 12px; }
.mn-tag {
  font-size: 11px;
  color: var(--accent);
  font-family: 'Menlo', 'Consolas', monospace;
}
.round-tag {
  font-size: 11px;
  color: var(--log-meta);
}
.content {
  margin: 0;
  white-space: pre-wrap;
  word-break: break-all;
  font-family: 'Menlo', 'Consolas', monospace;
  font-size: 12px;
  color: var(--log-text);
  background: transparent;
}
.content.ack { color: var(--log-ack); }
.error-text { color: var(--log-error); }
</style>
