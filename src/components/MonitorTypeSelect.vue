<template>
  <el-form label-width="80px" size="default">
    <el-form-item label="监测类型">
      <el-radio-group v-model="model.monitor" @change="emit('change', model.monitor)">
        <el-radio value="water">废水</el-radio>
        <el-radio value="gas">废气</el-radio>
      </el-radio-group>
    </el-form-item>
  </el-form>
</template>

<script setup>
defineProps({
  model: { type: Object, required: true }
})
const emit = defineEmits(['change'])
</script>
