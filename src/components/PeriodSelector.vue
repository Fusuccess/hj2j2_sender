<template>
  <el-form label-width="80px" size="default">
    <el-form-item label="报文周期">
      <el-radio-group v-model="model.period">
        <el-radio value="minute">分钟 (2011)</el-radio>
        <el-radio value="hour">小时 (2061)</el-radio>
        <el-radio value="day">日 (2031)</el-radio>
      </el-radio-group>
    </el-form-item>
  </el-form>
</template>

<script setup>
defineProps({
  model: { type: Object, required: true }
})
</script>
