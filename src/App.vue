<template>
  <DisclaimerDialog v-if="!accepted" @accept="handleAccept" />
  <div v-else class="app-root">
    <SideNav v-model:active-tab="activeTab" />
    <main class="main-area">
      <SimulatorPanel v-if="activeTab === 'water'" key="water" monitor="water" />
      <SimulatorPanel v-else-if="activeTab === 'gas'" key="gas" monitor="gas" />
      <ParserPanel v-else-if="activeTab === 'parse'" key="parse" />
    </main>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import SideNav from './components/SideNav.vue'
import SimulatorPanel from './components/SimulatorPanel.vue'
import ParserPanel from './components/ParserPanel.vue'
import DisclaimerDialog from './components/DisclaimerDialog.vue'
import { isDisclaimerAccepted, markDisclaimerAccepted } from './config/disclaimer.js'

const activeTab = ref('water')
const accepted = ref(isDisclaimerAccepted())

function handleAccept() {
  markDisclaimerAccepted()
  accepted.value = true
}
</script>

<style scoped>
.app-root {
  display: flex;
  height: 100vh;
  overflow: hidden;
  background: var(--app-bg);
}

.main-area {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  background: var(--app-bg);
}
</style>
