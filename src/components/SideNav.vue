<template>
  <aside class="side-nav">
    <div class="brand">
      <AppLogo :size="40" />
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
      <div class="footer-right">
        <button
          type="button"
          class="theme-btn"
          :title="theme === 'dark' ? '切换亮色主题' : '切换暗色主题'"
          @click="toggleTheme"
        >
          <span v-if="theme === 'dark'" class="theme-icon" v-html="sunIcon" />
          <span v-else class="theme-icon" v-html="moonIcon" />
        </button>
        <span class="version">v{{ about.version }}</span>
      </div>
    </div>

    <el-dialog
      v-model="aboutVisible"
      :title="about.appName"
      width="440px"
      align-center
      class="about-dialog"
    >
      <div class="about-content">
        <AppLogo :size="56" class="about-logo-wrap" />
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
import { useTheme } from '../composables/useTheme.js'
import AppLogo from './AppLogo.vue'

defineProps({
  activeTab: { type: String, default: 'water' }
})
const emit = defineEmits(['update:activeTab'])

const aboutVisible = ref(false)
const { theme, toggleTheme } = useTheme()

const sunIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>'
const moonIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>'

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
  },
  {
    id: 'parse',
    label: '报文解析',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/></svg>'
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
  background: var(--sidebar-bg);
  color: var(--sidebar-text-muted);
  border-right: 1px solid var(--sidebar-border);
  transition: background-color 0.25s ease, border-color 0.25s ease;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 24px 20px 20px;
  border-bottom: 1px solid var(--sidebar-border);
}

.brand-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.brand-title {
  color: var(--sidebar-title);
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.brand-sub {
  font-size: 11px;
  color: var(--sidebar-text-muted);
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
  color: var(--sidebar-text-muted);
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
  color: var(--sidebar-text);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s ease;
  text-align: left;
  position: relative;
}

.nav-item:hover:not(.disabled) {
  background: var(--sidebar-hover);
  color: var(--sidebar-title);
}

.nav-item.active {
  background: var(--sidebar-active-bg);
  color: var(--sidebar-active-text);
  box-shadow: inset 3px 0 0 var(--sidebar-active-border);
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
  background: var(--sidebar-hover);
  color: var(--sidebar-text-muted);
}

.nav-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-top: 1px solid var(--sidebar-border);
}

.footer-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.about-btn,
.theme-btn {
  border: none;
  background: transparent;
  color: var(--sidebar-text-muted);
  font-size: 12px;
  cursor: pointer;
  padding: 4px;
  transition: color 0.2s;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.about-btn:hover,
.theme-btn:hover {
  color: var(--sidebar-active-text);
}

.theme-icon {
  width: 16px;
  height: 16px;
  display: flex;
}

.theme-icon :deep(svg) {
  width: 16px;
  height: 16px;
}

.version {
  font-size: 11px;
  color: var(--sidebar-text-muted);
}

.about-content {
  text-align: center;
}

.about-logo-wrap {
  margin: 0 auto 12px;
}

.about-name {
  margin: 0 0 4px;
  font-size: 16px;
  color: var(--app-text);
}

.about-version {
  margin: 0 0 20px;
  font-size: 13px;
  color: var(--app-text-muted);
}

.about-list {
  margin: 0;
  text-align: left;
  border-top: 1px solid var(--app-border);
  padding-top: 16px;
}

.about-list dt {
  font-size: 12px;
  color: var(--app-text-muted);
  font-weight: 500;
  margin-bottom: 4px;
}

.about-list dd {
  margin: 0 0 14px;
  font-size: 13px;
  color: var(--app-text-secondary);
  word-break: break-word;
  white-space: pre-line;
  line-height: 1.6;
}

.about-list dd:last-child {
  margin-bottom: 0;
}

.about-link {
  color: var(--accent);
  text-decoration: none;
}

.about-link:hover {
  text-decoration: underline;
}
</style>
