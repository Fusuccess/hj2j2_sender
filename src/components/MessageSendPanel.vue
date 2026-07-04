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
          <div class="field-label-row">
            <label>DataTime</label>
            <el-tooltip placement="top" effect="light" :show-after="200" popper-class="datatime-tooltip-popper">
              <template #content>
                <div class="datatime-tip">
                  <p><strong>手动填写格式</strong></p>
                  <p>14 位数字：<code>yyyyMMddHHmmss</code></p>
                  <p>示例：<code>20260704143000</code></p>
                  <p class="tip-divider"><strong>留空自动生成</strong></p>
                  <p>{{ autoRuleText }}</p>
                  <p v-if="model.count > 1" class="tip-batch">
                    批量发送时，第 N 条在首条基础上递增：
                    {{ batchOffsetText }}
                  </p>
                </div>
              </template>
              <span class="help-icon" tabindex="0">?</span>
            </el-tooltip>
          </div>
          <el-input
            v-model="model.dataTime"
            placeholder="yyyyMMddHHmmss，如 20260704143000"
            clearable
            maxlength="14"
          />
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

const autoRuleText = computed(() => {
  const map = {
    minute: '取当前时间，秒归零。例：14:30:25 → 14:30:00',
    hour: '取当前整点，分秒归零。例：14:30:25 → 14:00:00',
    day: '取当天 0 点。例：2026-07-04 14:30 → 2026-07-04 00:00:00'
  }
  return map[props.model.period] || map.hour
})

const batchOffsetText = computed(() => {
  const map = {
    minute: '每条 +1 分钟',
    hour: '每条 +1 小时',
    day: '每条 +1 天'
  }
  return map[props.model.period] || map.hour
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

.field-label-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.help-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #e2e8f0;
  color: #64748b;
  font-size: 11px;
  font-weight: 700;
  cursor: help;
  line-height: 1;
  user-select: none;
}

.help-icon:hover {
  background: #0ea5e9;
  color: #fff;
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

<style>
.datatime-tooltip-popper .datatime-tip {
  max-width: 280px;
  font-size: 12px;
  line-height: 1.6;
  color: #334155;
}

.datatime-tooltip-popper .datatime-tip p {
  margin: 0 0 6px;
}

.datatime-tooltip-popper .datatime-tip p:last-child {
  margin-bottom: 0;
}

.datatime-tooltip-popper .datatime-tip code {
  padding: 1px 4px;
  border-radius: 4px;
  background: #f1f5f9;
  font-family: 'Menlo', 'Consolas', monospace;
  font-size: 11px;
}

.datatime-tooltip-popper .datatime-tip .tip-divider {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px dashed #e2e8f0;
}

.datatime-tooltip-popper .datatime-tip .tip-batch {
  color: #64748b;
  font-size: 11px;
}
</style>
