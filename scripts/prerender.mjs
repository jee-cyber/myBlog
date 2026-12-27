import { build } from 'vite'

// Finish loading the renderer before resolving lazy routes which share its data.
await build({ build: { ssr: 'src/prerender.ts', target: 'node20', outDir: '.ssg', copyPublicDir: false } })
const { render } = await import('../.ssg/prerender.js')
await render()

// The local publisher waits for this exact Pages build before comparing content.
if (process.env.GITHUB_ACTIONS === 'true' && /^[a-f0-9]{40}$/.test(process.env.GITHUB_SHA ?? '')) {
  const { writeFile } = await import('node:fs/promises')
  await writeFile('dist/revision.txt', process.env.GITHUB_SHA + '\n')
}
