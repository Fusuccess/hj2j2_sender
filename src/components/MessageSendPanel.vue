<template>
  <div class="message-send">
    <div class="block">
      <div class="block-label">报文周期</div>
      <div class="period-cards">
        <button
          v-for="item in periodOptions"
          :key="item.value"
          type="button"
          class="period-card"
          :class="{ active: model.period === item.value }"
          @click="model.period = item.value"
        >
          <span class="period-name">{{ item.name }}</span>
          <span class="period-cn">CN={{ item.cn }}</span>
        </button>
      </div>
    </div>

    <div class="block divider">
      <div class="block-label">发送参数</div>
      <div class="field-list">
        <div class="field-item">
          <label>发送条数</label>
          <el-input-number
            v-model="model.count"
            :min="1"
            :max="9999"
            controls-position="right"
            style="width: 100%"
          />
        </div>
        <div class="field-item">
          <label>间隔 (ms)</label>
          <el-input-number
            v-model="model.intervalMs"
            :min="0"
            :max="600000"
            :step="100"
            controls-position="right"
            style="width: 100%"
          />
        </div>
        <div class="field-item">
          <label>ACK 超时 (ms)</label>
          <el-input-number
            v-model="model.timeoutMs"
            :min="100"
            :max="60000"
            :step="500"
            controls-position="right"
            style="width: 100%"
          />
        </div>
        <div class="field-item">
          <label>DataTime</label>
          <el-input v-model="model.dataTime" placeholder="留空则自动生成" clearable />
        </div>
      </div>
    </div>

    <div class="block actions">
      <el-button type="primary" size="large" :loading="sending" @click="emit('preview')">
        预览报文
      </el-button>
      <el-button type="success" size="large" :loading="sending" :disabled="!canSend" @click="emit('send')">
        发送
      </el-button>
      <el-button type="danger" size="large" plain :disabled="!sending" @click="emit('stop')">
        停止
      </el-button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  model: { type: Object, required: true },
  monitor: { type: String, default: 'water' },
  sending: { type: Boolean, default: false },
  canSend: { type: Boolean, default: true }
})
const emit = defineEmits(['preview', 'send', 'stop'])

const periodOptions = computed(() => {
  const minute = props.monitor === 'gas'
    ? { value: 'minute', name: '分钟数据', cn: '2051' }
    : { value: 'minute', name: '实时数据', cn: '2011' }
  return [
    minute,
    { value: 'hour', name: '小时数据', cn: '2061' },
    { value: 'day', name: '日数据', cn: '2031' }
  ]
})
</script>

<style scoped>
.message-send {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.block-label {
  font-size: 12px;
  font-weight: 600;
  color: #64748b;
  margin-bottom: 10px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.block.divider {
  padding-top: 20px;
  border-top: 1px solid #eef2f6;
}

.period-cards {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.period-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 12px 14px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: #f8fafc;
  cursor: pointer;
  transition: all 0.2s ease;
  text-align: left;
}

.period-card:hover {
  border-color: #94a3b8;
  background: #fff;
}

.period-card.active {
  border-color: #0ea5e9;
  background: #f0f9ff;
  box-shadow: 0 0 0 1px rgba(14, 165, 233, 0.2);
}

.period-name {
  font-size: 14px;
  font-weight: 500;
  color: #334155;
}

.period-card.active .period-name {
  color: #0284c7;
}

.period-cn {
  font-size: 12px;
  color: #94a3b8;
  font-family: 'Menlo', 'Consolas', monospace;
}

.period-card.active .period-cn {
  color: #0ea5e9;
}

.field-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.field-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field-item label {
  font-size: 13px;
  color: #475569;
  font-weight: 500;
}

.actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 4px;
}

.actions .el-button {
  width: 100%;
  margin: 0;
}
</style>
