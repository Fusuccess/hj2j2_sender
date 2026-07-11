<template>
  <div class="message-send">
    <div class="block">
      <div class="block-label">发送模式</div>
      <div class="mode-cards">
        <button
          type="button"
          class="mode-card"
          :class="{ active: model.sendMode === 'factor' }"
          @click="model.sendMode = 'factor'"
        >
          <span class="mode-name">因子组帧</span>
          <span class="mode-desc">勾选因子自动生成报文</span>
        </button>
        <button
          type="button"
          class="mode-card"
          :class="{ active: model.sendMode === 'raw' }"
          @click="model.sendMode = 'raw'"
        >
          <span class="mode-name">原文推送</span>
          <span class="mode-desc">填写报文原文直接发送</span>
        </button>
        <button
          type="button"
          class="mode-card"
          :class="{ active: model.sendMode === 'concurrent' }"
          @click="model.sendMode = 'concurrent'"
        >
          <span class="mode-name">模拟并发</span>
          <span class="mode-desc">多 MN 同时发送测稳定性</span>
        </button>
      </div>
    </div>

    <template v-if="model.sendMode === 'factor'">
      <div class="block divider">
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
    </template>

    <div class="block divider">
      <div class="block-label">发送参数</div>
      <div class="field-list">
        <template v-if="model.sendMode === 'concurrent'">
          <div class="field-item">
            <label>模拟方式</label>
            <el-radio-group v-model="model.concurrentRunMode" size="small" class="run-mode-group">
              <el-radio-button label="count">按次数</el-radio-button>
              <el-radio-button label="duration">按持续时间</el-radio-button>
            </el-radio-group>
          </div>
          <div v-if="model.concurrentRunMode === 'count'" class="field-item">
            <label>发送轮次</label>
            <el-input-number
              v-model="model.concurrentRoundCount"
              :min="1"
              :max="99999"
              controls-position="right"
              style="width: 100%"
            />
            <p class="field-hint">每轮所有已启用 MN 同时发送 1 次</p>
          </div>
          <div v-else class="field-item">
            <label>持续时长 (秒)</label>
            <el-input-number
              v-model="model.concurrentDurationSec"
              :min="1"
              :max="86400"
              :step="10"
              controls-position="right"
              style="width: 100%"
            />
            <p class="field-hint">在指定时间内循环并发发送，直到到时或手动停止</p>
          </div>
          <div class="field-item">
            <label>轮次间隔 (ms)</label>
            <el-input-number
              v-model="model.intervalMs"
              :min="0"
              :max="600000"
              :step="100"
              controls-position="right"
              style="width: 100%"
            />
            <p class="field-hint">每轮并发发送完成后的等待时间</p>
          </div>
        </template>
        <template v-else>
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
        </template>
        <div class="field-item">
          <div class="field-label-row">
            <label>ACK 超时 (ms)</label>
            <el-tooltip placement="top" effect="light" :show-after="200" popper-class="datatime-tooltip-popper">
              <template #content>
                <div class="datatime-tip">
                  <p><strong>作用</strong></p>
                  <p>报文经 TCP 发出后，等待目标服务器返回 HJ212 应答（ACK）的最长时间。</p>

                  <p class="tip-divider"><strong>超时后会发生什么</strong></p>
                  <ul class="batch-rule-list">
                    <li>若在时限内<strong>未收到任何应答</strong>，本条发送记为失败，日志显示「等待 ACK 超时」</li>
                    <li>若已收到部分/完整应答，则按实际内容判定成功或失败</li>
                  </ul>

                  <p class="tip-divider"><strong>如何设置</strong></p>
                  <p class="tip-note">默认 <code>5000</code> ms，适用于本地或低延迟环境。</p>
                  <ul class="batch-rule-list">
                    <li>服务端处理较慢时，适当增大（如 10000～30000）</li>
                    <li>开启「模拟网络延迟」或「慢速传输」时，建议 ≥ 延迟时间 + 3000 ms</li>
                    <li>批量发送间隔与 ACK 超时无关，仅控制两条报文之间的等待</li>
                  </ul>

                  <p class="tip-example">例：慢速传输 5000 ms → ACK 超时建议 ≥ 8000 ms</p>
                </div>
              </template>
              <span class="help-icon" tabindex="0">?</span>
            </el-tooltip>
          </div>
          <el-input-number
            v-model="model.timeoutMs"
            :min="100"
            :max="60000"
            :step="500"
            controls-position="right"
            style="width: 100%"
          />
        </div>
        <div class="field-item latency-field">
          <div class="field-label-row latency-switch-row">
            <label>模拟网络延迟</label>
            <el-switch v-model="model.simulateLatency" />
          </div>
          <template v-if="model.simulateLatency">
            <div class="latency-controls">
              <div class="latency-control">
                <span class="latency-control-label">延迟 (ms)</span>
                <el-input-number
                  v-model="model.latencyMs"
                  :min="0"
                  :max="120000"
                  :step="100"
                  controls-position="right"
                  style="width: 100%"
                />
              </div>
              <div class="latency-control">
                <span class="latency-control-label">模拟方式</span>
                <el-select v-model="model.latencyMode" style="width: 100%">
                  <el-option label="发送前等待" value="beforeSend" />
                  <el-option label="慢速传输" value="slowTransmit" />
                </el-select>
              </div>
            </div>
            <p class="field-hint">{{ latencyHint }}</p>
          </template>
        </div>
        <div v-if="model.sendMode === 'factor'" class="field-item">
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
  if (props.model.sendMode === 'raw') {
    return `共 ${props.model.count} 条：单条原文时将重复发送；多条原文按顺序发送`
  }
  return `共 ${props.model.count} 条：DataTime 依次递增（${batchStepText.value} / 条），不会相同`
})

const latencyHint = computed(() => {
  if (props.model.latencyMode === 'slowTransmit') {
    return '连接成功后分片慢速写入报文，模拟弱网带宽；高延迟时请适当增大 ACK 超时'
  }
  return '每条报文发送前先等待指定毫秒数，模拟高 RTT / 网络排队；高延迟时请适当增大 ACK 超时'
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

.mode-cards {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.mode-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  width: 100%;
  padding: 12px 14px;
  border: 1px solid var(--app-border-strong);
  border-radius: 10px;
  background: var(--period-card-bg);
  cursor: pointer;
  transition: all 0.2s ease;
  text-align: left;
}

.mode-card:hover {
  border-color: var(--card-hover-border);
  background: var(--app-surface);
}

.mode-card.active {
  border-color: var(--accent);
  background: var(--period-card-active-bg);
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--accent) 20%, transparent);
}

.mode-name {
  font-size: 14px;
  font-weight: 500;
  color: var(--app-text-secondary);
}

.mode-card.active .mode-name {
  color: var(--accent-hover);
}

.mode-desc {
  font-size: 12px;
  color: var(--app-text-muted);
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

.latency-switch-row {
  justify-content: space-between;
}

.latency-controls {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.latency-control {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.latency-control-label {
  font-size: 12px;
  color: var(--app-text-muted);
}

.run-mode-group {
  width: 100%;
}

.run-mode-group :deep(.el-radio-button) {
  flex: 1;
}

.run-mode-group :deep(.el-radio-button__inner) {
  width: 100%;
}
</style>
