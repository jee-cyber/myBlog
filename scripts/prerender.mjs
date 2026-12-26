import { build } from 'vite'

// Finish loading the renderer before resolving lazy routes which share its data.
await build({ build: { ssr: 'src/prerender.ts', target: 'node20', outDir: '.ssg', copyPublicDir: false } })
const { render } = await import('../.ssg/prerender.js')
await render()
