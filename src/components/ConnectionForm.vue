<template>
  <el-form label-width="72px" size="default" class="conn-form">
    <el-form-item label="目标地址">
      <el-input v-model="model.host" placeholder="127.0.0.1" />
    </el-form-item>
    <el-form-item label="端口">
      <el-input-number
        v-model="model.port"
        :min="1"
        :max="65535"
        controls-position="right"
        style="width: 100%"
      />
    </el-form-item>
    <el-form-item label="连接">
      <div class="test-row">
        <el-button type="primary" plain :loading="testing" @click="emit('test')">
          连接测试
        </el-button>
        <el-tag v-if="testStatus === 'success'" type="success" size="small" effect="light">已连通</el-tag>
        <el-tag v-else-if="testStatus === 'fail'" type="danger" size="small" effect="light">不可达</el-tag>
      </div>
    </el-form-item>
    <el-form-item label="MN">
      <el-input v-model="model.mn" placeholder="设备 MN" />
    </el-form-item>
    <el-form-item label="PW">
      <el-input v-model="model.pw" placeholder="123456" show-password />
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
.conn-form :deep(.el-form-item) {
  margin-bottom: 16px;
}
.test-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
</style>
