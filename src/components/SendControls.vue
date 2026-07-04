<template>
  <el-form label-width="72px" size="default" class="send-form">
    <el-row :gutter="12">
      <el-col :span="12">
        <el-form-item label="发送条数">
          <el-input-number v-model="model.count" :min="1" :max="9999" controls-position="right" style="width: 100%" />
        </el-form-item>
      </el-col>
      <el-col :span="12">
        <el-form-item label="间隔ms">
          <el-input-number v-model="model.intervalMs" :min="0" :max="600000" :step="100" controls-position="right" style="width: 100%" />
        </el-form-item>
      </el-col>
    </el-row>
    <el-row :gutter="12">
      <el-col :span="12">
        <el-form-item label="ACK超时">
          <el-input-number v-model="model.timeoutMs" :min="100" :max="60000" :step="500" controls-position="right" style="width: 100%" />
        </el-form-item>
      </el-col>
      <el-col :span="12">
        <el-form-item label="DataTime">
          <el-input v-model="model.dataTime" placeholder="自动生成" clearable />
        </el-form-item>
      </el-col>
    </el-row>
    <el-form-item class="action-row">
      <el-button type="primary" :loading="sending" @click="emit('preview')">预览报文</el-button>
      <el-button type="success" :loading="sending" :disabled="!canSend" @click="emit('send')">发送</el-button>
      <el-button type="danger" plain :disabled="!sending" @click="emit('stop')">停止</el-button>
    </el-form-item>
  </el-form>
</template>

<script setup>
defineProps({
  model: { type: Object, required: true },
  sending: { type: Boolean, default: false },
  canSend: { type: Boolean, default: true }
})
const emit = defineEmits(['preview', 'send', 'stop'])
</script>

<style scoped>
.send-form {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px dashed #e8ecf1;
}
.send-form :deep(.el-form-item) {
  margin-bottom: 14px;
}
.action-row {
  margin-bottom: 0 !important;
}
.action-row :deep(.el-form-item__content) {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
</style>
