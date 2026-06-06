import type { CameraWaypoint } from '@/types/portal'

export const cameraPath: CameraWaypoint[] = [
  { pos: [0, 5, 12], lookAt: [0, 1, 0] },
  { pos: [0, 3.5, 9], lookAt: [0, 1, 0] },
  { pos: [-2, 4, 7], lookAt: [2, 1, 0] },
  { pos: [0, 2.5, 6], lookAt: [0, 2, 0] },
]

export function interpolateCamera(
  progress: number,
  waypoints: CameraWaypoint[],
): { pos: [number, number, number]; lookAt: [number, number, number] } {
  const clamped = Math.max(0, Math.min(1, progress))
  const segments = waypoints.length - 1
  const scaled = clamped * segments
  const index = Math.min(Math.floor(scaled), segments - 1)
  const t = scaled - index

  const from = waypoints[index]
  const to = waypoints[index + 1]

  return {
    pos: [
      from.pos[0] + (to.pos[0] - from.pos[0]) * t,
      from.pos[1] + (to.pos[1] - from.pos[1]) * t,
      from.pos[2] + (to.pos[2] - from.pos[2]) * t,
    ],
    lookAt: [
      from.lookAt[0] + (to.lookAt[0] - from.lookAt[0]) * t,
      from.lookAt[1] + (to.lookAt[1] - from.lookAt[1]) * t,
      from.lookAt[2] + (to.lookAt[2] - from.lookAt[2]) * t,
    ],
  }
}
