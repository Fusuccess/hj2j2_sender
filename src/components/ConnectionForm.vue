<template>
  <el-form label-width="80px" size="default">
    <el-form-item label="目标地址">
      <el-input v-model="model.host" placeholder="127.0.0.1" />
    </el-form-item>
    <el-form-item label="端口">
      <el-input-number v-model="model.port" :min="1" :max="65535" controls-position="right" style="width: 100%" />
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
  model: { type: Object, required: true }
})
</script>
