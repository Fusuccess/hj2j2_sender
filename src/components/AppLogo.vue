<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    class="app-logo"
    aria-hidden="true"
  >
    <defs>
      <linearGradient :id="gradId" x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
        <stop stop-color="#0EA5E9" />
        <stop offset="1" stop-color="#059669" />
      </linearGradient>
      <linearGradient :id="shineId" x1="12" y1="8" x2="36" y2="40" gradientUnits="userSpaceOnUse">
        <stop stop-color="#FFFFFF" stop-opacity="0.32" />
        <stop offset="1" stop-color="#FFFFFF" stop-opacity="0" />
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="12" :fill="`url(#${gradId})`" />
    <rect width="48" height="48" rx="12" :fill="`url(#${shineId})`" />
    <path d="M14 14V34" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" />
    <path d="M14 24H24" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" />
    <path d="M24 14V34" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" />
    <path d="M29 18C33.5 18 37 21.5 37 26" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" opacity="0.95" />
    <path d="M29 26C34.8 26 39.5 30.7 39.5 36.5" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" opacity="0.78" />
    <circle cx="37" cy="26" r="1.8" fill="#FFFFFF" opacity="0.92" />
    <circle cx="39.5" cy="36.5" r="1.5" fill="#FFFFFF" opacity="0.78" />
  </svg>
</template>

<script setup>
defineProps({
  size: { type: [Number, String], default: 40 }
})

const gradId = `logo-bg-${Math.random().toString(36).slice(2, 9)}`
const shineId = `logo-shine-${Math.random().toString(36).slice(2, 9)}`
</script>

<style scoped>
.app-logo {
  display: block;
  flex-shrink: 0;
}
</style>
