<template>
  <div class="raw-frame-panel">
    <el-input
      v-model="modelValue"
      type="textarea"
      :rows="14"
      placeholder="粘贴 HJ212 报文原文，支持：&#10;1. 完整帧：##长度+body+CRC&#10;2. 仅 body：QN=...;ST=...;CP=&&...&&（自动补 CRC 与帧头）&#10;3. 多条报文：用空行分隔，或以 ## 开头分段"
      class="frame-input"
    />
    <div class="toolbar">
      <el-button size="small" @click="handleClear">清空</el-button>
      <el-button size="small" @click="handlePaste">粘贴</el-button>
    </div>
    <p class="hint">原文模式下直接推送报文内容，不再组帧；MN/PW 等以报文内字段为准</p>
  </div>
</template>

<script setup>
import { ElMessage } from 'element-plus'

const modelValue = defineModel({ type: String, default: '' })

function handleClear() {
  modelValue.value = ''
}

async function handlePaste() {
  try {
    const text = await navigator.clipboard.readText()
    if (text) {
      modelValue.value = text.trim()
      ElMessage.success('已从剪贴板粘贴')
    }
  } catch {
    ElMessage.error('无法读取剪贴板')
  }
}
</script>

<style scoped>
.raw-frame-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex: 1;
  min-height: 0;
}

.frame-input {
  flex: 1;
}

.frame-input :deep(textarea) {
  height: 100% !important;
  min-height: 280px;
  font-family: 'Menlo', 'Consolas', monospace;
  font-size: 12px;
  line-height: 1.5;
}

.toolbar {
  display: flex;
  gap: 8px;
}

.hint {
  margin: 0;
  font-size: 11px;
  color: var(--field-hint);
  line-height: 1.4;
}
</style>
