<template>
  <DisclaimerDialog v-if="!accepted" @accept="handleAccept" />
  <div v-else class="app-root">
    <SideNav v-model:active-tab="activeTab" />
    <main class="main-area">
      <SimulatorPanel
        v-show="activeTab === 'water'"
        monitor="water"
        class="tab-panel"
        :active="activeTab === 'water'"
      />
      <SimulatorPanel
        v-show="activeTab === 'gas'"
        monitor="gas"
        class="tab-panel"
        :active="activeTab === 'gas'"
      />
      <ParserPanel v-show="activeTab === 'parse'" class="tab-panel" />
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

.tab-panel {
  height: 100%;
}
</style>
