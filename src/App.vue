<script setup lang="ts">
// We can add a navigation bar or other global elements here later
</script>

<template>
  <div id="app-wrapper">
    <!-- This will render the component for the current route -->
    <router-view />
  </div>
</template>

<style>
/* Reset some default styles for consistency */
body {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  background-color: #f0f2f5;
  color: #333;
}

#app-wrapper {
  max-width: 1280px;
  margin: 0 auto;
  padding: 2rem;
  font-weight: normal;
}
</style>