<template>
  <div class="vignette-overlay" aria-hidden="true" />
</template>

<style scoped>
.vignette-overlay {
  position: fixed;
  inset: 0;
  z-index: 9997;
  pointer-events: none;
  background: radial-gradient(
    ellipse at center,
    transparent 50%,
    rgba(0, 0, 0, 0.6) 100%
  );
}
</style>
