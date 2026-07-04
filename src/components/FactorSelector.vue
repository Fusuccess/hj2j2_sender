<template>
  <div class="factor-selector">
    <div class="toolbar">
      <el-input
        v-model="keyword"
        placeholder="搜索编码或名称"
        clearable
        style="width: 220px"
      />
      <el-button size="small" @click="selectAll">全选</el-button>
      <el-button size="small" @click="invertSelection">反选</el-button>
      <el-button size="small" type="primary" plain @click="selectCommon">常用因子</el-button>
      <span class="count">已选 {{ selectedCodes.length }} / {{ factors.length }}</span>
    </div>

    <el-table
      :data="filteredFactors"
      height="100%"
      size="small"
      border
      stripe
      class="factor-table"
      @selection-change="handleSelectionChange"
      ref="tableRef"
    >
      <el-table-column type="selection" width="42" :selectable="() => true" />
      <el-table-column prop="code" label="编码" width="100" />
      <el-table-column prop="name" label="名称" min-width="140" show-overflow-tooltip />
      <el-table-column label="单位" width="90">
        <template #default="{ row }">{{ row.concentrationUnit || '-' }}</template>
      </el-table-column>
      <el-table-column label="自定义值" width="120">
        <template #default="{ row }">
          <el-input
            v-model="customValues[row.code]"
            size="small"
            placeholder="随机"
            clearable
            :disabled="!selectedSet.has(row.code)"
          />
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>

<script setup>
import { computed, ref, watch, nextTick, onMounted } from 'vue'

const props = defineProps({
  factors: { type: Array, default: () => [] },
  selectedCodes: { type: Array, default: () => [] },
  customValues: { type: Object, required: true },
  monitor: { type: String, default: 'water' }
})

const emit = defineEmits(['update:selectedCodes'])

const keyword = ref('')
const tableRef = ref(null)
const syncing = ref(false)

const COMMON_WATER = ['w00000', 'w01001', 'w01018', 'w21003', 'w21011']
const COMMON_GAS = ['a34013', 'a21026', 'a21002', 'a24088']

const filteredFactors = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  if (!kw) return props.factors
  return props.factors.filter(f =>
    f.code.toLowerCase().includes(kw) ||
    f.name.toLowerCase().includes(kw)
  )
})

const selectedSet = computed(() => new Set(props.selectedCodes))

function handleSelectionChange(rows) {
  if (syncing.value) return
  emit('update:selectedCodes', rows.map(r => r.code))
}

function selectAll() {
  emit('update:selectedCodes', props.factors.map(f => f.code))
}

function invertSelection() {
  const set = new Set(props.selectedCodes)
  emit('update:selectedCodes', props.factors.filter(f => !set.has(f.code)).map(f => f.code))
}

function selectCommon() {
  const codes = props.monitor === 'gas' ? COMMON_GAS : COMMON_WATER
  const available = new Set(props.factors.map(f => f.code))
  emit('update:selectedCodes', codes.filter(c => available.has(c)))
}

async function syncTableSelection() {
  await nextTick()
  if (!tableRef.value) return
  syncing.value = true
  tableRef.value.clearSelection()
  const set = new Set(props.selectedCodes)
  for (const row of filteredFactors.value) {
    if (set.has(row.code)) {
      tableRef.value.toggleRowSelection(row, true)
    }
  }
  syncing.value = false
}

watch(() => props.selectedCodes, syncTableSelection, { deep: true })
watch(filteredFactors, syncTableSelection)
watch(() => props.factors, syncTableSelection, { deep: true })
onMounted(syncTableSelection)
</script>

<style scoped>
.factor-selector {
  display: flex;
  flex-direction: column;
  gap: 10px;
  height: 100%;
  min-height: 280px;
}
.factor-table {
  flex: 1;
  border-radius: 8px;
  overflow: hidden;
}
.toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.count {
  margin-left: auto;
  color: #909399;
  font-size: 13px;
}
</style>
