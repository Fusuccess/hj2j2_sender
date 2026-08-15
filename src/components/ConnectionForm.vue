<template>
  <div class="connection-form">
    <div class="block">
      <div class="block-label">服务端</div>
      <div class="field-list">
        <div class="field-item">
          <label>目标地址</label>
          <el-input v-model="model.host" placeholder="127.0.0.1" />
        </div>
        <div class="field-item">
          <label>端口</label>
          <el-input-number
            v-model="model.port"
            :min="1"
            :max="65535"
            controls-position="right"
            style="width: 100%"
          />
        </div>
      </div>
    </div>

    <div class="block divider">
      <div class="block-label">{{ hideMn ? '设备认证' : '设备认证' }}</div>
      <div class="field-list">
        <div v-if="!hideMn" class="field-item">
          <label>MN</label>
          <el-input v-model="model.mn" placeholder="设备 MN" />
        </div>
        <div v-else class="field-item">
          <p class="pw-hint">并发模式下 MN 在右侧列表配置，此处仅填写 PW</p>
        </div>
        <div class="field-item">
          <label>PW</label>
          <el-input v-model="model.pw" placeholder="123456" show-password />
        </div>
        <div v-if="!hideSt" class="field-item">
          <label>ST 系统编码</label>
          <el-select v-model="model.st" style="width: 100%" placeholder="选择 ST">
            <el-option
              v-for="item in stOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </div>
      </div>
    </div>

    <div class="block test-block">
      <el-button
        type="primary"
        size="large"
        plain
        class="test-btn"
        :loading="testing"
        @click="emit('test')"
      >
        连接测试
      </el-button>
      <div v-if="testStatus" class="test-result" :class="testStatus">
        <span class="result-dot" />
        <span v-if="testStatus === 'success'">
          {{ model.host }}:{{ model.port }} 连接成功
        </span>
        <span v-else>
          {{ model.host }}:{{ model.port }} 无法连接，请检查地址与端口
        </span>
      </div>
      <p v-else class="test-hint">填写完成后测试 TCP 是否可达，再发送报文</p>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { getStOptions } from '../data/protocolLabels.js'

const props = defineProps({
  model: { type: Object, required: true },
  monitor: { type: String, default: 'water' },
  testing: { type: Boolean, default: false },
  testStatus: { type: String, default: '' },
  hideMn: { type: Boolean, default: false },
  hideSt: { type: Boolean, default: false }
})
const emit = defineEmits(['test'])

const stOptions = computed(() => getStOptions(props.monitor))
</script>

<style scoped>
.connection-form {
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

.pw-hint {
  margin: 0;
  font-size: 12px;
  color: var(--field-hint);
  line-height: 1.5;
}

.test-block {
  padding-top: 4px;
}

.test-btn {
  width: 100%;
  margin: 0;
}

.test-hint {
  margin: 10px 0 0;
  font-size: 12px;
  color: var(--field-hint);
  line-height: 1.5;
  text-align: center;
}

.test-result {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
  padding: 10px 12px;
  border-radius: 8px;
  font-size: 13px;
  line-height: 1.4;
}

.test-result.success {
  background: #f0fdf4;
  color: #15803d;
  border: 1px solid #bbf7d0;
}

.test-result.fail {
  background: #fef2f2;
  color: #b91c1c;
  border: 1px solid #fecaca;
}

.result-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.test-result.success .result-dot {
  background: #22c55e;
}

.test-result.fail .result-dot {
  background: #ef4444;
}
</style>
