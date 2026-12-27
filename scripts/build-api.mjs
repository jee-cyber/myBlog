import { execFileSync } from 'node:child_process'

const windows = process.platform === 'win32'
execFileSync(windows ? 'cmd.exe' : 'sh', [
  ...(windows ? ['/d', '/c', 'mvnw.cmd'] : ['./mvnw']), '-q', 'package',
], { cwd: new URL('../backend/', import.meta.url), stdio: 'inherit' })
