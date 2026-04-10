<script setup>
import { RouterLink, useRoute } from 'vue-router'

const route = useRoute()

function isActive(pathPrefix) {
  return route.path.startsWith(pathPrefix)
}
</script>

<template>
  <div class="app-shell">
    <header class="topbar">
      <div>
        <p class="eyebrow">South African Tax Invoice</p>
        <h1>Invoice Generator</h1>
      </div>
      <div class="today-chip">{{ new Date().toLocaleDateString('en-ZA') }}</div>
    </header>

    <nav class="main-nav">
      <RouterLink to="/invoices/new" class="nav-link" :class="{ active: isActive('/invoices') }">Invoice Editor</RouterLink>
      <RouterLink to="/clients" class="nav-link" :class="{ active: isActive('/clients') }">Clients</RouterLink>
      <RouterLink to="/history" class="nav-link" :class="{ active: isActive('/history') }">Invoice History</RouterLink>
    </nav>

    <main class="content"><slot /></main>
  </div>
</template>
