<template>
  <el-form label-width="72px" size="default" class="period-form">
    <el-form-item label="报文周期">
      <el-radio-group v-model="model.period" class="period-group">
        <el-radio-button value="minute">{{ minuteLabel }}</el-radio-button>
        <el-radio-button value="hour">小时 2061</el-radio-button>
        <el-radio-button value="day">日 2031</el-radio-button>
      </el-radio-group>
    </el-form-item>
  </el-form>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  model: { type: Object, required: true },
  monitor: { type: String, default: 'water' }
})

const minuteLabel = computed(() =>
  props.monitor === 'gas' ? '分钟 2051' : '实时 2011'
)
</script>

<style scoped>
.period-form :deep(.el-form-item) {
  margin-bottom: 0;
}
.period-group {
  display: flex;
  flex-wrap: wrap;
}
.period-group :deep(.el-radio-button__inner) {
  padding: 8px 12px;
  font-size: 12px;
}
</style>
