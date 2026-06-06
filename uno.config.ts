import { defineConfig, presetIcons, presetUno } from 'unocss'

export default defineConfig({
  presets: [presetUno(), presetIcons()],
  theme: {
    fontFamily: {
      hud: ['Orbitron', 'sans-serif'],
      sans: ['IBM Plex Sans SC', 'sans-serif'],
      mono: ['JetBrains Mono', 'monospace'],
    },
  },
})
