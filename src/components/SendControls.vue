<template>
  <el-form label-width="80px" size="default">
    <el-form-item label="发送条数">
      <el-input-number v-model="model.count" :min="1" :max="9999" controls-position="right" style="width: 100%" />
    </el-form-item>
    <el-form-item label="间隔(ms)">
      <el-input-number v-model="model.intervalMs" :min="0" :max="600000" :step="100" controls-position="right" style="width: 100%" />
    </el-form-item>
    <el-form-item label="ACK超时">
      <el-input-number v-model="model.timeoutMs" :min="100" :max="60000" :step="500" controls-position="right" style="width: 100%" />
    </el-form-item>
    <el-form-item label="DataTime">
      <el-input v-model="model.dataTime" placeholder="留空则自动生成" clearable />
    </el-form-item>
    <el-form-item>
      <el-button type="primary" :loading="sending" @click="emit('preview')">预览报文</el-button>
      <el-button type="success" :loading="sending" :disabled="!canSend" @click="emit('send')">发送</el-button>
      <el-button type="danger" :disabled="!sending" @click="emit('stop')">停止</el-button>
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
