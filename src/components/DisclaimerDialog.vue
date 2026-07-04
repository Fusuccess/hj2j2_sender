<template>
  <div class="disclaimer-overlay">
    <div class="disclaimer-panel">
      <div class="disclaimer-header">
        <AppLogo :size="48" />
        <div>
          <h2 class="disclaimer-title">{{ content.title }}</h2>
          <p class="disclaimer-sub">{{ about.appName }} · 首次启动须确认</p>
        </div>
      </div>

      <div class="disclaimer-body">
        <div class="warning-badge">⚠ 切勿用于非法用途</div>
        <p v-for="(text, index) in content.paragraphs" :key="index" class="disclaimer-paragraph">
          {{ text }}
        </p>
      </div>

      <div class="disclaimer-confirm">
        <p class="confirm-hint">{{ content.inputHint }}</p>
        <el-input
          v-model="inputValue"
          :placeholder="`请输入：${content.confirmPhrase}`"
          clearable
          size="large"
          @keyup.enter="handleConfirm"
        />
        <p v-if="inputValue && !canConfirm" class="confirm-error">
          输入不正确，请准确输入「{{ content.confirmPhrase }}」
        </p>
      </div>

      <div class="disclaimer-actions">
        <el-button
          type="primary"
          size="large"
          :disabled="!canConfirm"
          @click="handleConfirm"
        >
          确认并进入软件
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import AppLogo from './AppLogo.vue'
import { aboutInfo as about } from '../config/about.js'
import { disclaimerContent as content } from '../config/disclaimer.js'

const emit = defineEmits(['accept'])

const inputValue = ref('')

const canConfirm = computed(() => inputValue.value.trim() === content.confirmPhrase)

function handleConfirm() {
  if (!canConfirm.value) return
  emit('accept')
}
</script>

<style scoped>
.disclaimer-overlay {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: color-mix(in srgb, var(--app-bg) 70%, #000 30%);
  backdrop-filter: blur(6px);
}

.disclaimer-panel {
  width: 100%;
  max-width: 560px;
  max-height: calc(100vh - 48px);
  overflow-y: auto;
  background: var(--app-surface);
  border: 1px solid var(--app-border);
  border-radius: 16px;
  box-shadow: 0 24px 48px rgba(0, 0, 0, 0.18);
  padding: 28px 28px 24px;
}

.disclaimer-header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
}

.disclaimer-title {
  margin: 0 0 4px;
  font-size: 20px;
  font-weight: 600;
  color: var(--app-text);
}

.disclaimer-sub {
  margin: 0;
  font-size: 13px;
  color: var(--app-text-muted);
}

.disclaimer-body {
  padding: 16px;
  border-radius: 12px;
  background: var(--app-surface-muted);
  border: 1px solid var(--app-border);
  margin-bottom: 20px;
}

.warning-badge {
  display: inline-block;
  margin-bottom: 12px;
  padding: 6px 12px;
  border-radius: 8px;
  background: #fef2f2;
  color: #b91c1c;
  font-size: 14px;
  font-weight: 600;
  border: 1px solid #fecaca;
}

html.dark .warning-badge {
  background: rgba(127, 29, 29, 0.35);
  color: #fca5a5;
  border-color: rgba(248, 113, 113, 0.35);
}

.disclaimer-paragraph {
  margin: 0 0 12px;
  font-size: 14px;
  line-height: 1.7;
  color: var(--app-text-secondary);
}

.disclaimer-paragraph:last-child {
  margin-bottom: 0;
}

.disclaimer-confirm {
  margin-bottom: 20px;
}

.confirm-hint {
  margin: 0 0 10px;
  font-size: 13px;
  color: var(--app-text-secondary);
  font-weight: 500;
}

.confirm-error {
  margin: 8px 0 0;
  font-size: 12px;
  color: #ef4444;
}

.disclaimer-actions {
  display: flex;
  justify-content: flex-end;
}

.disclaimer-actions .el-button {
  min-width: 160px;
}
</style>
