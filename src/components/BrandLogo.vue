<script setup>
import { BRAND, LOGO } from '../brand.js'
</script>

<template>
  <div class="brand">
    <svg class="brand__logo" viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" rx="10" :fill="LOGO.background" />
      <path
        v-for="path in LOGO.paths"
        :key="path.d"
        :d="path.d"
        :stroke="path.color"
        :stroke-width="LOGO.strokeWidth"
        fill="none"
        stroke-linecap="round"
      />
    </svg>
    <p class="brand__text">
      <strong>{{ BRAND.name }}</strong>
      <span>{{ BRAND.tagline }}</span>
    </p>
  </div>
</template>
