import { useCallback, useEffect, useRef, useState } from 'react'
import { startResearch, subscribeToResearchEvents } from '@/services/matterResearchApi'
import type { Workspace } from '@/types/workspace'

export type BulkGenerationStatus = 'starting' | 'started' | 'already_running' | 'complete' | 'error'

/** Classification is triggered server-side right after the run succeeds (see runManager.ts's triggerClassification) and
 * pushes its own events onto the same run's stream -- but a few of its outer failure paths (e.g. the Markdown not being
 * published yet) never emit classification_failed, so this is a safety net to settle the row anyway rather than leaving
 * it on "Started" forever. */
const CLASSIFICATION_FALLBACK_MS = 20_000

/**
 * Kicks off a Matter Summary + classification run (the same `POST .../research`
 * call GenerateSummaryButton makes for one workspace, see useMatterResearch.ts)
 * for many workspaces at once from the Workspace table, then follows each run's
 * own SSE event stream (same pattern as useMatterResearch.ts) to know when it's
 * actually done -- not just accepted -- so the row can flip to "Complete" and
 * the caller can refresh that workspace's values without a page reload.
 *
 * `statusByWorkspaceId` is keyed by workspace id and persists across table
 * re-renders/tab switches so a status badge still shows after the selection
 * that triggered it is gone.
 */
export function useBulkMatterGeneration(options: { onRunSettled?: (workspaceId: string) => void } = {}) {
  const { onRunSettled } = options
  const [statusByWorkspaceId, setStatusByWorkspaceId] = useState<Record<string, BulkGenerationStatus>>({})
  const [isGenerating, setIsGenerating] = useState(false)
  const trackingRef = useRef<Map<string, { unsubscribe: () => void; fallbackTimer?: number }>>(new Map())

  useEffect(() => {
    const tracking = trackingRef.current
    return () => {
      tracking.forEach(({ unsubscribe, fallbackTimer }) => {
        unsubscribe()
        window.clearTimeout(fallbackTimer)
      })
      tracking.clear()
    }
  }, [])

  const trackRun = useCallback(
    (workspaceId: string, runId: string) => {
      trackingRef.current.get(workspaceId)?.unsubscribe()

      const settle = (status: 'complete' | 'error') => {
        const entry = trackingRef.current.get(workspaceId)
        window.clearTimeout(entry?.fallbackTimer)
        entry?.unsubscribe()
        trackingRef.current.delete(workspaceId)
        setStatusByWorkspaceId((prev) => ({ ...prev, [workspaceId]: status }))
        onRunSettled?.(workspaceId)
      }

      const unsubscribe = subscribeToResearchEvents(runId, {
        onEvent: (event) => {
          switch (event.type) {
            case 'run_failed':
            case 'run_cancelled':
              settle('error')
              break
            case 'run_succeeded': {
              const entry = trackingRef.current.get(workspaceId)
              if (entry) entry.fallbackTimer = window.setTimeout(() => settle('complete'), CLASSIFICATION_FALLBACK_MS)
              break
            }
            case 'classification_completed':
            case 'classification_failed':
              settle('complete')
              break
            default:
              break
          }
        },
      })

      trackingRef.current.set(workspaceId, { unsubscribe })
    },
    [onRunSettled],
  )

  const generate = useCallback(
    async (workspaces: Workspace[]) => {
      if (workspaces.length === 0) return
      setIsGenerating(true)
      setStatusByWorkspaceId((prev) => {
        const next = { ...prev }
        for (const workspace of workspaces) next[workspace.id] = 'starting'
        return next
      })

      await Promise.all(
        workspaces.map(async (workspace) => {
          try {
            const { runId, alreadyInProgress } = await startResearch(workspace.id)
            setStatusByWorkspaceId((prev) => ({ ...prev, [workspace.id]: alreadyInProgress ? 'already_running' : 'started' }))
            trackRun(workspace.id, runId)
          } catch {
            setStatusByWorkspaceId((prev) => ({ ...prev, [workspace.id]: 'error' }))
          }
        }),
      )

      setIsGenerating(false)
    },
    [trackRun],
  )

  return { statusByWorkspaceId, isGenerating, generate }
}
