<template>
  <div class="app-root">
    <SideNav v-model:active-tab="activeTab" />
    <main class="main-area">
      <SimulatorPanel v-if="activeTab === 'water'" key="water" monitor="water" />
      <SimulatorPanel v-else-if="activeTab === 'gas'" key="gas" monitor="gas" />
    </main>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import SideNav from './components/SideNav.vue'
import SimulatorPanel from './components/SimulatorPanel.vue'

const activeTab = ref('water')
</script>

<style>
html, body, #app {
  margin: 0;
  height: 100%;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  background: #f1f5f9;
}
</style>

<style scoped>
.app-root {
  display: flex;
  height: 100vh;
  overflow: hidden;
}

.main-area {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  background: #f1f5f9;
}
</style>
