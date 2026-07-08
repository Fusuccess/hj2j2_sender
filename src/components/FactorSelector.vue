<template>
  <div class="factor-selector">
    <div class="toolbar">
      <el-input
        v-model="keyword"
        placeholder="搜索编码或名称"
        clearable
        class="search-input"
      />
      <el-button size="small" @click="selectAll">全选</el-button>
      <el-button size="small" @click="invertSelection">反选</el-button>
      <el-button size="small" type="primary" plain @click="selectCommon">常用因子</el-button>
      <span class="count">已选 {{ selectedCodes.length }} / {{ factors.length }}</span>
    </div>

    <div class="code-mode-row">
      <span class="code-mode-label">报文编码</span>
      <el-radio-group v-model="codeMode" size="small">
        <el-radio-button label="standard">标准编码</el-radio-button>
        <el-radio-button label="legacy">旧版编码</el-radio-button>
      </el-radio-group>
      <span class="code-mode-hint">
        {{ codeMode === 'legacy' ? '如 011、B01、S02、01' : '如 w01018、a34013' }}
      </span>
    </div>

    <div ref="tableWrapRef" class="table-wrap">
      <el-table
        :data="filteredFactors"
        :height="tableHeight"
        size="small"
        border
        stripe
        class="factor-table"
        @selection-change="handleSelectionChange"
        ref="tableRef"
      >
      <el-table-column type="selection" width="44" />
      <el-table-column label="发送编码" width="108">
        <template #default="{ row }">
          <span class="code-cell">{{ displayCode(row) }}</span>
        </template>
      </el-table-column>
      <el-table-column v-if="codeMode === 'legacy'" label="标准编码" width="108">
        <template #default="{ row }">
          <span class="standard-code">{{ row.code }}</span>
        </template>
      </el-table-column>
      <el-table-column v-else-if="hasAliasFactors" label="旧版编码" width="96">
        <template #default="{ row }">
          <span v-if="row.aliasCode" class="alias-code">{{ row.aliasCode }}</span>
          <span v-else class="text-muted">-</span>
        </template>
      </el-table-column>
      <el-table-column prop="name" label="名称" min-width="200" show-overflow-tooltip />
      <el-table-column label="单位" width="100">
        <template #default="{ row }">{{ row.concentrationUnit || '-' }}</template>
      </el-table-column>
      <el-table-column label="自定义值" min-width="140" width="160">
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
  </div>
</template>

<script setup>
import { computed, ref, watch, nextTick, onMounted, onUnmounted } from 'vue'

const props = defineProps({
  factors: { type: Array, default: () => [] },
  selectedCodes: { type: Array, default: () => [] },
  codeMode: { type: String, default: 'standard' },
  customValues: { type: Object, required: true },
  monitor: { type: String, default: 'water' }
})

const emit = defineEmits(['update:selectedCodes', 'update:codeMode'])

const codeMode = computed({
  get: () => props.codeMode,
  set: value => emit('update:codeMode', value)
})

const keyword = ref('')
const tableRef = ref(null)
const tableWrapRef = ref(null)
const tableHeight = ref(320)
const syncing = ref(false)
let resizeObserver = null

function updateTableHeight() {
  if (!tableWrapRef.value) return
  tableHeight.value = Math.max(tableWrapRef.value.clientHeight, 200)
}

const COMMON_WATER = ['w00000', 'w01001', 'w01018', 'w21003', 'w21011']
const COMMON_GAS = ['a34013', 'a21026', 'a21002', 'a24088']

const hasAliasFactors = computed(() => props.factors.some(f => f.aliasCode))

const filteredFactors = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  if (!kw) return props.factors
  return props.factors.filter(f =>
    f.code.toLowerCase().includes(kw) ||
    f.name.toLowerCase().includes(kw) ||
    String(f.aliasCode || '').toLowerCase().includes(kw)
  )
})

function displayCode(row) {
  if (codeMode.value === 'legacy' && row.aliasCode) {
    return row.aliasCode
  }
  return row.code
}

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
watch(() => props.codeMode, () => nextTick(updateTableHeight))

onMounted(() => {
  syncTableSelection()
  updateTableHeight()
  if (tableWrapRef.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(updateTableHeight)
    resizeObserver.observe(tableWrapRef.value)
  }
})

onUnmounted(() => {
  resizeObserver?.disconnect()
})
</script>

<style scoped>
.factor-selector {
  display: flex;
  flex-direction: column;
  gap: 10px;
  height: 100%;
  min-height: 0;
  overflow: hidden;
}

.table-wrap {
  flex: 1;
  min-height: 200px;
  overflow: hidden;
}

.factor-table {
  width: 100%;
}
.toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.search-input {
  width: 240px;
  flex-shrink: 0;
}
.count {
  margin-left: auto;
  color: #909399;
  font-size: 13px;
}

.code-mode-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.code-mode-label {
  font-size: 13px;
  color: var(--app-text-secondary);
}

.code-mode-hint {
  font-size: 12px;
  color: var(--app-text-muted);
}

.standard-code,
.alias-code,
.code-cell {
  font-family: 'Menlo', 'Consolas', monospace;
  font-size: 12px;
}

.text-muted {
  color: var(--app-text-muted);
}
</style>
