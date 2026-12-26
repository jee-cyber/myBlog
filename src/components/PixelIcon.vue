<script setup lang="ts">
defineProps<{ kind: 'post' | 'folder' }>()
</script>
<template>
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" shape-rendering="crispEdges">
    <path v-if="kind === 'post'" fill-rule="evenodd" d="M4 2h12v2h2v2h2v2h2v12h-2v2H4v-2H2V4h2zm0 2v16h16V10h-6V4zm12 2v2h2V6zM7 8h5v2H7zm0 4h10v2H7zm0 4h8v2H7z"/>
    <path v-else fill-rule="evenodd" d="M1 4h9v2h2v1h9v2h2v10h-2v2H3v-2H1zm2 2v5h18V9H10V8H8V6zm0 7v6h18v-6z"/>
  </svg>
</template>
