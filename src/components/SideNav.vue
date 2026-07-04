<template>
  <aside class="side-nav">
    <div class="brand">
      <div class="brand-icon">H</div>
      <div class="brand-text">
        <span class="brand-title">HJ212 模拟器</span>
        <span class="brand-sub">TCP 数据发送工具</span>
      </div>
    </div>

    <nav class="nav-body">
      <div class="nav-group">
        <div class="nav-group-title">HJ212_TCP</div>
        <button
          v-for="item in hj212Items"
          :key="item.id"
          class="nav-item"
          :class="{ active: activeTab === item.id }"
          @click="emit('update:activeTab', item.id)"
        >
          <span class="nav-icon" v-html="item.icon" />
          <span class="nav-label">{{ item.label }}</span>
        </button>
      </div>

      <div class="nav-group nav-group-future">
        <div class="nav-group-title">后续拓展</div>
        <button
          v-for="item in futureItems"
          :key="item.id"
          class="nav-item disabled"
          disabled
        >
          <span class="nav-icon" v-html="item.icon" />
          <span class="nav-label">{{ item.label }}</span>
          <span class="nav-badge">敬请期待</span>
        </button>
      </div>
    </nav>

    <div class="nav-footer">
      <button type="button" class="about-btn" @click="aboutVisible = true">关于</button>
      <span class="version">v{{ about.version }}</span>
    </div>

    <el-dialog
      v-model="aboutVisible"
      :title="about.appName"
      width="440px"
      align-center
      class="about-dialog"
    >
      <div class="about-content">
        <div class="about-logo">H</div>
        <h3 class="about-name">{{ about.appName }}</h3>
        <p class="about-version">版本 {{ about.version }}</p>

        <dl class="about-list">
          <dt>作者主站</dt>
          <dd>
            <a href="#" class="about-link" @click.prevent="openSite">{{ about.authorSiteLabel }}</a>
          </dd>
          <dt>软件协议</dt>
          <dd>{{ about.agreement }}</dd>
          <dt>软件许可</dt>
          <dd>{{ about.license }}</dd>
        </dl>
      </div>
      <template #footer>
        <el-button type="primary" @click="aboutVisible = false">确定</el-button>
      </template>
    </el-dialog>
  </aside>
</template>

<script setup>
import { ref } from 'vue'
import { aboutInfo as about } from '../config/about.js'

defineProps({
  activeTab: { type: String, default: 'water' }
})
const emit = defineEmits(['update:activeTab'])

const aboutVisible = ref(false)

const hj212Items = [
  {
    id: 'water',
    label: '废水监测设备模拟',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>'
  },
  {
    id: 'gas',
    label: '废气监测设备模拟',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2"/></svg>'
  }
]

const futureItems = [
  {
    id: 'future-1',
    label: '更多协议模拟',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/></svg>'
  }
]

function openSite() {
  if (window.hj212?.openExternal) {
    window.hj212.openExternal(about.authorSite)
  } else {
    window.open(about.authorSite, '_blank')
  }
}
</script>

<style scoped>
.side-nav {
  width: 240px;
  min-width: 240px;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: linear-gradient(180deg, #0f172a 0%, #1e293b 100%);
  color: #94a3b8;
  border-right: 1px solid rgba(255, 255, 255, 0.06);
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 24px 20px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.brand-icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: linear-gradient(135deg, #0ea5e9, #0284c7);
  color: #fff;
  font-weight: 700;
  font-size: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(14, 165, 233, 0.35);
}

.brand-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.brand-title {
  color: #f1f5f9;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.brand-sub {
  font-size: 11px;
  color: #64748b;
}

.nav-body {
  flex: 1;
  padding: 16px 12px;
  overflow-y: auto;
}

.nav-group {
  margin-bottom: 24px;
}

.nav-group-title {
  padding: 0 12px 8px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #64748b;
}

.nav-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  margin-bottom: 4px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: #cbd5e1;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s ease;
  text-align: left;
  position: relative;
}

.nav-item:hover:not(.disabled) {
  background: rgba(255, 255, 255, 0.06);
  color: #f1f5f9;
}

.nav-item.active {
  background: rgba(14, 165, 233, 0.15);
  color: #38bdf8;
  box-shadow: inset 3px 0 0 #0ea5e9;
}

.nav-item.disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.nav-icon {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.nav-icon :deep(svg) {
  width: 18px;
  height: 18px;
}

.nav-label {
  flex: 1;
  line-height: 1.4;
}

.nav-badge {
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.08);
  color: #64748b;
}

.nav-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
}

.about-btn {
  border: none;
  background: transparent;
  color: #94a3b8;
  font-size: 12px;
  cursor: pointer;
  padding: 4px 0;
  transition: color 0.2s;
}

.about-btn:hover {
  color: #38bdf8;
}

.version {
  font-size: 11px;
  color: #475569;
}

.about-content {
  text-align: center;
}

.about-logo {
  width: 56px;
  height: 56px;
  margin: 0 auto 12px;
  border-radius: 14px;
  background: linear-gradient(135deg, #0ea5e9, #0284c7);
  color: #fff;
  font-size: 24px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

.about-name {
  margin: 0 0 4px;
  font-size: 16px;
  color: #1e293b;
}

.about-version {
  margin: 0 0 20px;
  font-size: 13px;
  color: #94a3b8;
}

.about-list {
  margin: 0;
  text-align: left;
  border-top: 1px solid #eef2f6;
  padding-top: 16px;
}

.about-list dt {
  font-size: 12px;
  color: #94a3b8;
  font-weight: 500;
  margin-bottom: 4px;
}

.about-list dd {
  margin: 0 0 14px;
  font-size: 13px;
  color: #334155;
  word-break: break-word;
  white-space: pre-line;
  line-height: 1.6;
}

.about-list dd:last-child {
  margin-bottom: 0;
}

.about-link {
  color: #0ea5e9;
  text-decoration: none;
}

.about-link:hover {
  text-decoration: underline;
}
</style>
