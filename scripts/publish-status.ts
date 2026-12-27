export interface PublishStatus {
  state: 'idle' | 'running' | 'success' | 'failed'
  stage: 'idle' | 'prepare' | 'build' | 'push' | 'deploy' | 'verify' | 'retry' | 'done'
  message: string
  attempt: number
  sha?: string
  runUrl?: string
  checked?: number
  total?: number
  differences?: string[]
  startedAt?: string
  finishedAt?: string
  revision?: string
}
