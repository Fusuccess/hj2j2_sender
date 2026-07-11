<template>
  <div class="concurrent-mn-panel">
    <div class="toolbar">
      <el-button size="small" type="primary" plain @click="addRow">添加 MN</el-button>
      <el-button size="small" @click="enableAll">全部启用</el-button>
      <el-button size="small" @click="disableAll">全部停用</el-button>
      <el-button size="small" @click="downloadTemplate">下载模板</el-button>
      <el-button size="small" type="primary" @click="triggerImport">导入列表</el-button>
      <input
        ref="fileInputRef"
        type="file"
        accept=".xlsx,.xls,.csv,.tsv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv,text/tab-separated-values"
        class="file-input"
        @change="handleFileChange"
      />
      <span class="count">已启用 {{ enabledCount }} / {{ list.length }}</span>
    </div>

    <el-table :data="list" border stripe size="small" max-height="220" empty-text="请添加 MN">
      <el-table-column label="启用" width="56" align="center">
        <template #default="{ row }">
          <el-checkbox v-model="row.enabled" />
        </template>
      </el-table-column>
      <el-table-column label="MN" min-width="160">
        <template #default="{ row }">
          <el-input v-model="row.mn" size="small" placeholder="设备 MN" clearable />
        </template>
      </el-table-column>
      <el-table-column label="数据类型" width="148">
        <template #default="{ row }">
          <el-select v-model="row.period" size="small" style="width: 100%">
            <el-option
              v-for="item in periodOptions"
              :key="item.value"
              :label="`${item.name} (${item.cn})`"
              :value="item.value"
            />
          </el-select>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="64" align="center">
        <template #default="{ $index }">
          <el-button
            size="small"
            type="danger"
            link
            :disabled="list.length <= 1"
            @click="removeRow($index)"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <p class="hint">
      每轮并发发送时，所有已启用的 MN 将同时向目标服务器推送报文（因子统一使用右侧配置）。
      支持 Excel（.xlsx/.xls）、CSV、TSV 导入，列：MN、启用（1/0）、数据类型（实时/分钟/小时/日 或 2011/2061/2031）。
    </p>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getPeriodOptions } from '../utils/periodOptions.js'
import { downloadMnListTemplate, parseMnListFile } from '../utils/mnListImport.js'

const props = defineProps({
  list: { type: Array, required: true },
  monitor: { type: String, default: 'water' }
})

const emit = defineEmits(['update:list'])

const fileInputRef = ref(null)
const periodOptions = computed(() => getPeriodOptions(props.monitor))

const enabledCount = computed(() =>
  props.list.filter(item => item.enabled && String(item.mn || '').trim()).length
)

function createRow() {
  return {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    enabled: true,
    mn: '',
    period: 'hour'
  }
}

function updateList(next) {
  emit('update:list', next)
}

function addRow() {
  updateList([...props.list, createRow()])
}

function removeRow(index) {
  if (props.list.length <= 1) return
  updateList(props.list.filter((_, i) => i !== index))
}

function enableAll() {
  updateList(props.list.map(item => ({ ...item, enabled: true })))
}

function disableAll() {
  updateList(props.list.map(item => ({ ...item, enabled: false })))
}

async function downloadTemplate() {
  try {
    await downloadMnListTemplate(props.monitor)
  } catch (error) {
    ElMessage.error(error.message || '模板下载失败')
  }
}

function triggerImport() {
  fileInputRef.value?.click()
}

function resetFileInput() {
  if (fileInputRef.value) {
    fileInputRef.value.value = ''
  }
}

async function applyImportedRows(rows, mode) {
  const next =
    mode === 'append'
      ? [...props.list.filter(item => String(item.mn || '').trim()), ...rows]
      : rows

  if (next.length === 0) {
    updateList([createRow()])
  } else {
    updateList(next)
  }

  ElMessage.success(mode === 'append' ? `已追加 ${rows.length} 条 MN` : `已导入 ${rows.length} 条 MN`)
}

async function handleFileChange(event) {
  const file = event.target.files?.[0]
  resetFileInput()
  if (!file) return

  try {
    const { rows, errors } = await parseMnListFile(file)

    if (rows.length === 0) {
      const detail = errors.map(item => `第 ${item.line} 行：${item.message}`).join('；')
      ElMessage.error(detail || '未解析到有效 MN 记录')
      return
    }

    if (errors.length > 0) {
      ElMessage.warning(`已跳过 ${errors.length} 行无效数据`)
    }

    try {
      await ElMessageBox.confirm(
        `成功解析 ${rows.length} 条 MN，请选择导入方式。`,
        '导入 MN 列表',
        {
          confirmButtonText: '替换现有',
          cancelButtonText: '追加到末尾',
          distinguishCancelAndClose: true,
          type: 'info'
        }
      )
      await applyImportedRows(rows, 'replace')
    } catch (action) {
      if (action === 'cancel') {
        await applyImportedRows(rows, 'append')
      }
    }
  } catch (error) {
    ElMessage.error(error.message || '导入失败')
  }
}
</script>

<style scoped>
.concurrent-mn-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-height: 0;
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.count {
  margin-left: auto;
  font-size: 12px;
  color: var(--app-text-muted);
}

.hint {
  margin: 0;
  font-size: 12px;
  color: var(--app-text-muted);
  line-height: 1.5;
}

.file-input {
  display: none;
}
</style>
