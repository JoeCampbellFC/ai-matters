import { useCallback, useMemo, useRef } from 'react'

export type WidgetGenerationStatus = 'pending' | 'generating' | 'materialising' | 'ready'

interface MaterialisationQueueOptions {
  staggerMs: number
  revealMs: number
  onStatusChange: (id: string, status: WidgetGenerationStatus) => void
  onActiveChange: (id: string | null) => void
  onComplete: () => void
}

/**
 * Schedules a staged pending -> materialising -> ready sweep across widget
 * ids, one at a time, so completed widgets appear to construct in sequence
 * rather than all at once. Timer-based rather than data-driven because the
 * backend returns the full projection in one response (see
 * dashboardProjectionService.ts) -- there's no per-widget "ready" event to
 * react to yet, so this is what paces the reveal in the meantime.
 */
export function useMaterialisationQueue() {
  const timers = useRef<number[]>([])

  const cancel = useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id))
    timers.current = []
  }, [])

  const start = useCallback(
    (ids: string[], options: MaterialisationQueueOptions) => {
      cancel()
      const { staggerMs, revealMs, onStatusChange, onActiveChange, onComplete } = options

      if (ids.length === 0) {
        onActiveChange(null)
        onComplete()
        return
      }

      ids.forEach((id, index) => {
        const startAt = index * staggerMs
        timers.current.push(
          window.setTimeout(() => {
            onActiveChange(id)
            onStatusChange(id, 'materialising')
          }, startAt),
        )
        timers.current.push(
          window.setTimeout(
            () => {
              onStatusChange(id, 'ready')
              if (index === ids.length - 1) {
                onActiveChange(null)
                onComplete()
              }
            },
            startAt + revealMs,
          ),
        )
      })
    },
    [cancel],
  )

  // Stable return reference -- callers (useDashboardGeneration) depend on `queue` identity
  // in effects, and `start`/`cancel` alone being memoized isn't enough if the object
  // wrapping them is rebuilt every render.
  return useMemo(() => ({ start, cancel }), [start, cancel])
}
