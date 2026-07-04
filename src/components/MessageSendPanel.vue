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
          <p v-if="model.count > 1" class="field-hint">{{ batchCountHint }}</p>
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
                  <p><strong>手动选择时间</strong></p>
                  <p>使用下方时间选择器选取，报文中将转为 <code>yyyyMMddHHmmss</code></p>
                  <p>点击清除按钮可恢复自动生成</p>

                  <p class="tip-divider"><strong>与报文周期联动</strong></p>
                  <p class="tip-note">
                    留空时 DataTime 随上方「报文周期」自动生成。切换周期后，基准时间与批量递增单位都会变化。
                  </p>
                  <ul class="period-rule-list">
                    <li
                      v-for="item in periodTimeRules"
                      :key="item.period"
                      :class="{ active: model.period === item.period }"
                    >
                      <span class="rule-name">{{ item.name }}</span>
                      <span class="rule-desc">{{ item.rule }}</span>
                      <span class="rule-example">例 {{ item.example }}</span>
                    </li>
                  </ul>

                  <p class="tip-divider"><strong>当前：{{ currentPeriodName }}</strong></p>
                  <p>{{ autoRuleText }}</p>

                  <p class="tip-divider"><strong>批量发送（发送条数 &gt; 1）</strong></p>
                  <p class="tip-note">
                    每条报文的 DataTime <strong>不相同</strong>，按序号递增，不会重复。
                  </p>
                  <ul class="batch-rule-list">
                    <li>第 1 条：基准时间（自动生成或手动选择）</li>
                    <li>第 2 条：基准 {{ batchStepText }}</li>
                    <li>第 N 条：基准 {{ batchStepNText }}</li>
                  </ul>
                  <p class="tip-example">{{ batchExampleText }}</p>
                  <p class="tip-note">
                    手动选择了 DataTime 时，同样从所选时间起递增。QN 每条也会变化；因子数值每条重新随机（除非自定义）。
                  </p>
                </div>
              </template>
              <span class="help-icon" tabindex="0">?</span>
            </el-tooltip>
          </div>
          <el-date-picker
            v-model="dataTimeValue"
            :type="pickerConfig.type"
            :format="pickerConfig.format"
            :placeholder="pickerConfig.placeholder"
            clearable
            style="width: 100%"
          />
          <p v-if="!model.dataTime" class="field-hint">{{ currentAutoHint }}</p>
          <p v-else class="field-hint field-hint-value">
            报文值：<code>{{ model.dataTime }}</code>
          </p>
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
import { computed, watch } from 'vue'

const props = defineProps({
  model: { type: Object, required: true },
  monitor: { type: String, default: 'water' },
  sending: { type: Boolean, default: false },
  canSend: { type: Boolean, default: true }
})
const emit = defineEmits(['preview', 'send', 'stop'])

function parseDataTimeString(str) {
  if (!str || !/^\d{14}$/.test(str)) return null
  return new Date(
    Number(str.slice(0, 4)),
    Number(str.slice(4, 6)) - 1,
    Number(str.slice(6, 8)),
    Number(str.slice(8, 10)),
    Number(str.slice(10, 12)),
    Number(str.slice(12, 14))
  )
}

function formatDataTimeFromPicker(date, period) {
  const d = new Date(date)
  if (period === 'day') {
    d.setHours(0, 0, 0, 0)
  } else if (period === 'hour') {
    d.setMinutes(0, 0, 0)
  } else {
    d.setSeconds(0, 0)
  }
  const pad = n => String(n).padStart(2, '0')
  return (
    String(d.getFullYear()) +
    pad(d.getMonth() + 1) +
    pad(d.getDate()) +
    pad(d.getHours()) +
    pad(d.getMinutes()) +
    pad(d.getSeconds())
  )
}

const pickerConfig = computed(() => {
  const map = {
    minute: {
      type: 'datetime',
      format: 'YYYY-MM-DD HH:mm',
      placeholder: '选择日期时间（精确到分钟）'
    },
    hour: {
      type: 'datetime',
      format: 'YYYY-MM-DD HH:00',
      placeholder: '选择日期时间（精确到小时）'
    },
    day: {
      type: 'date',
      format: 'YYYY-MM-DD',
      placeholder: '选择日期（自动为 0 点）'
    }
  }
  return map[props.model.period] || map.hour
})

const dataTimeValue = computed({
  get() {
    return parseDataTimeString(props.model.dataTime)
  },
  set(val) {
    if (!val) {
      props.model.dataTime = ''
      return
    }
    props.model.dataTime = formatDataTimeFromPicker(val, props.model.period)
  }
})

watch(
  () => props.model.period,
  period => {
    if (!props.model.dataTime) return
    const date = parseDataTimeString(props.model.dataTime)
    if (date) {
      props.model.dataTime = formatDataTimeFromPicker(date, period)
    }
  }
)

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

const currentPeriodName = computed(() => {
  const found = periodOptions.value.find(p => p.value === props.model.period)
  return found ? found.name : '小时数据'
})

const periodTimeRules = computed(() => {
  const minuteName = props.monitor === 'gas' ? '分钟数据' : '实时数据'
  return [
    {
      period: 'minute',
      name: minuteName,
      rule: '取当前时间，秒归零',
      example: '14:30:25 → 143000'
    },
    {
      period: 'hour',
      name: '小时数据',
      rule: '取当前整点，分秒归零',
      example: '14:30:25 → 140000'
    },
    {
      period: 'day',
      name: '日数据',
      rule: '取当天 00:00:00',
      example: '07-04 14:30 → 000000'
    }
  ]
})

const autoRuleText = computed(() => {
  const map = {
    minute: '基准为当前分钟（秒=00），如现在 14:30:25 → DataTime=…143000',
    hour: '基准为当前整点（分秒=00），如现在 14:30:25 → DataTime=…140000',
    day: '基准为当天零点，如现在 2026-07-04 14:30 → DataTime=20260704000000'
  }
  return map[props.model.period] || map.hour
})

const currentAutoHint = computed(() => {
  const map = {
    minute: `留空：按「${currentPeriodName.value}」自动生成（秒归零）`,
    hour: `留空：按「${currentPeriodName.value}」自动生成（整点）`,
    day: `留空：按「${currentPeriodName.value}」自动生成（当日 0 点）`
  }
  return map[props.model.period] || map.hour
})

const batchStepText = computed(() => {
  const map = {
    minute: '+1 分钟',
    hour: '+1 小时',
    day: '+1 天'
  }
  return map[props.model.period] || map.hour
})

const batchStepNText = computed(() => {
  const map = {
    minute: '+ (N−1) 分钟',
    hour: '+ (N−1) 小时',
    day: '+ (N−1) 天'
  }
  return map[props.model.period] || map.hour
})

const batchExampleText = computed(() => {
  const examples = {
    minute: '例：发送 2 条实时/分钟报文 → 第1条 …143000，第2条 …144000（相差 1 分钟）',
    hour: '例：发送 2 条小时报文 → 第1条 …140000，第2条 …150000（相差 1 小时）',
    day: '例：发送 2 条日报文 → 第1条 20260704000000，第2条 20260705000000（相差 1 天）'
  }
  return examples[props.model.period] || examples.hour
})

const batchCountHint = computed(() => {
  return `共 ${props.model.count} 条：DataTime 依次递增（${batchStepText.value} / 条），不会相同`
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
  color: var(--app-text-muted);
  margin-bottom: 10px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.block.divider {
  padding-top: 20px;
  border-top: 1px solid var(--app-border);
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
  border: 1px solid var(--app-border-strong);
  border-radius: 10px;
  background: var(--period-card-bg);
  cursor: pointer;
  transition: all 0.2s ease;
  text-align: left;
}

.period-card:hover {
  border-color: var(--card-hover-border);
  background: var(--app-surface);
}

.period-card.active {
  border-color: var(--accent);
  background: var(--period-card-active-bg);
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--accent) 20%, transparent);
}

.period-name {
  font-size: 14px;
  font-weight: 500;
  color: var(--app-text-secondary);
}

.period-card.active .period-name {
  color: var(--accent-hover);
}

.period-cn {
  font-size: 12px;
  color: var(--app-text-muted);
  font-family: 'Menlo', 'Consolas', monospace;
}

.period-card.active .period-cn {
  color: var(--accent);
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
  color: var(--app-text-secondary);
  font-weight: 500;
}

.field-label-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.field-hint {
  margin: 0;
  font-size: 11px;
  color: var(--field-hint);
  line-height: 1.4;
}

.field-hint-value code {
  font-family: 'Menlo', 'Consolas', monospace;
  font-size: 11px;
  color: var(--app-text-secondary);
  background: var(--code-bg);
  padding: 1px 4px;
  border-radius: 4px;
}

.help-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--app-border-strong);
  color: var(--app-text-muted);
  font-size: 11px;
  font-weight: 700;
  cursor: help;
  line-height: 1;
  user-select: none;
}

.help-icon:hover {
  background: var(--accent);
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
  max-width: 320px;
  font-size: 12px;
  line-height: 1.6;
  color: #334155;
}

.datatime-tooltip-popper .datatime-tip .tip-note {
  color: #64748b;
  font-size: 11px;
}

.datatime-tooltip-popper .period-rule-list {
  margin: 8px 0 0;
  padding: 0;
  list-style: none;
}

.datatime-tooltip-popper .period-rule-list li {
  padding: 6px 8px;
  margin-bottom: 4px;
  border-radius: 6px;
  background: #f8fafc;
  border: 1px solid #eef2f6;
}

.datatime-tooltip-popper .period-rule-list li.active {
  background: #f0f9ff;
  border-color: #bae6fd;
}

.datatime-tooltip-popper .period-rule-list .rule-name {
  display: block;
  font-weight: 600;
  color: #334155;
  font-size: 11px;
}

.datatime-tooltip-popper .period-rule-list li.active .rule-name {
  color: #0284c7;
}

.datatime-tooltip-popper .period-rule-list .rule-desc {
  display: block;
  font-size: 11px;
  color: #64748b;
}

.datatime-tooltip-popper .period-rule-list .rule-example {
  display: block;
  font-size: 10px;
  color: #94a3b8;
  font-family: 'Menlo', 'Consolas', monospace;
  margin-top: 2px;
}

.datatime-tooltip-popper .batch-rule-list {
  margin: 6px 0 0;
  padding-left: 18px;
  font-size: 11px;
  color: #475569;
  line-height: 1.7;
}

.datatime-tooltip-popper .tip-example {
  margin-top: 8px !important;
  padding: 6px 8px;
  border-radius: 6px;
  background: #f8fafc;
  font-size: 11px;
  color: #475569;
  font-family: 'Menlo', 'Consolas', monospace;
  line-height: 1.5;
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
