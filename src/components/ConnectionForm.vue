<template>
  <el-form label-width="80px" size="default">
    <el-form-item label="目标地址">
      <el-input v-model="model.host" placeholder="127.0.0.1" />
    </el-form-item>
    <el-form-item label="端口">
      <el-input-number v-model="model.port" :min="1" :max="65535" controls-position="right" style="width: 100%" />
    </el-form-item>
    <el-form-item label="连接">
      <div class="test-row">
        <el-button :loading="testing" @click="emit('test')">连接测试</el-button>
        <el-tag v-if="testStatus === 'success'" type="success" size="small">已连通</el-tag>
        <el-tag v-else-if="testStatus === 'fail'" type="danger" size="small">不可达</el-tag>
      </div>
    </el-form-item>
    <el-form-item label="MN">
      <el-input v-model="model.mn" placeholder="设备 MN" />
    </el-form-item>
    <el-form-item label="PW">
      <el-input v-model="model.pw" placeholder="123456" />
    </el-form-item>
  </el-form>
</template>

<script setup>
defineProps({
  model: { type: Object, required: true },
  testing: { type: Boolean, default: false },
  testStatus: { type: String, default: '' }
})
const emit = defineEmits(['test'])
</script>

<style scoped>
.test-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
</style>
