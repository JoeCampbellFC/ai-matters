import { useCallback, useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { useMatterDashboard } from './useMatterDashboard'
import { useMaterialisationQueue, type WidgetGenerationStatus } from './useMaterialisationQueue'
import {
  ANALYSIS_MESSAGE_INTERVAL_MS,
  ANALYSIS_STATUS_MESSAGES,
  MATERIALISE_DURATION_S,
  MATERIALISE_STAGGER_MS,
} from '@/components/matterDashboard/materialisation/constants'
import type { DashboardWidget } from '@/types/dashboard'

export type { WidgetGenerationStatus }

export type DashboardGenerationPhase = 'loading' | 'empty' | 'analysing' | 'materialising' | 'ready'

function orderedWidgetIds(widgets: DashboardWidget[]): string[] {
  return [...widgets].sort((a, b) => a.order - b.order).map((w) => w.id)
}

/**
 * Coordinates the AI Dashboard Materialisation experience on top of
 * useMatterDashboard's plain fetch/generate calls: tracks which phase the
 * page is in, a per-widget reveal status, and the status message to show.
 *
 * The backend (`POST /dashboard/generate`) is a single blocking call that
 * returns the whole projection at once -- there's no incremental
 * "widget.ready" event from the server yet. This hook paces a staged reveal
 * client-side on top of the completed response via useMaterialisationQueue,
 * built so a future streamed backend (see runManager.ts's SSE pattern for
 * the template) could drive `widgetStatus` directly instead of the queue.
 */
export function useDashboardGeneration(workspaceId: string) {
  const { data, loading, generating, error, generate: triggerGenerate } = useMatterDashboard(workspaceId)
  const prefersReducedMotion = useReducedMotion()
  const queue = useMaterialisationQueue()

  const [phase, setPhase] = useState<DashboardGenerationPhase>('loading')
  const [widgetStatus, setWidgetStatus] = useState<Record<string, WidgetGenerationStatus>>({})
  const [activeWidgetId, setActiveWidgetId] = useState<string | null>(null)
  const [analysisMessageIndex, setAnalysisMessageIndex] = useState(0)

  const awaitingResultRef = useRef(false)

  // Resets state when workspaceId changes, adjusted during render (React's
  // recommended pattern for this) rather than in an effect -- mirrors
  // useMatterProfile.ts/useMatterDashboard.ts.
  const [loadedForWorkspaceId, setLoadedForWorkspaceId] = useState(workspaceId)
  if (workspaceId !== loadedForWorkspaceId) {
    setLoadedForWorkspaceId(workspaceId)
    setPhase('loading')
    setWidgetStatus({})
    setActiveWidgetId(null)
  }

  // Refs/timers are only safe to touch outside of render -- this effect is
  // the counterpart to the render-time reset above (mirrors useMatterProfile.ts).
  useEffect(() => {
    awaitingResultRef.current = false
    queue.cancel()
  }, [workspaceId, queue])

  // Initial GET resolves: a dashboard that already existed shows immediately
  // (just the widgets' own mount transition), never the full scan -- that's
  // reserved for an explicit `generate()` call below. Pure state derivation,
  // so adjusted during render rather than in an effect.
  if (!loading && phase === 'loading') {
    if (!data?.generated || !data.projection) {
      setPhase('empty')
    } else {
      const settled: Record<string, WidgetGenerationStatus> = {}
      orderedWidgetIds(data.projection.widgets).forEach((id) => (settled[id] = 'ready'))
      setWidgetStatus(settled)
      setPhase('ready')
    }
  }

  const runMaterialisation = useCallback(
    (widgets: DashboardWidget[]) => {
      const ids = orderedWidgetIds(widgets)

      if (prefersReducedMotion || ids.length === 0) {
        const settled: Record<string, WidgetGenerationStatus> = {}
        ids.forEach((id) => (settled[id] = 'ready'))
        setWidgetStatus(settled)
        setActiveWidgetId(null)
        setPhase('ready')
        return
      }

      const pending: Record<string, WidgetGenerationStatus> = {}
      ids.forEach((id) => (pending[id] = 'pending'))
      setWidgetStatus(pending)
      setPhase('materialising')

      queue.start(ids, {
        staggerMs: MATERIALISE_STAGGER_MS,
        revealMs: MATERIALISE_DURATION_S * 1000,
        onStatusChange: (id, status) => setWidgetStatus((prev) => ({ ...prev, [id]: status })),
        onActiveChange: setActiveWidgetId,
        onComplete: () => setPhase('ready'),
      })
    },
    [prefersReducedMotion, queue],
  )

  // Rotates the ambient status message while there's no real composition to report on yet.
  useEffect(() => {
    if (phase !== 'analysing') return
    const id = window.setInterval(() => {
      setAnalysisMessageIndex((i) => (i + 1) % ANALYSIS_STATUS_MESSAGES.length)
    }, ANALYSIS_MESSAGE_INTERVAL_MS)
    return () => window.clearInterval(id)
  }, [phase])

  const generate = useCallback(async () => {
    queue.cancel()
    // Regenerating over existing widgets keeps them mounted and drops them
    // straight into a "generating" blueprint state, rather than clearing the
    // canvas like a first-time generation does (spec section 9).
    const existingIds = data?.projection ? orderedWidgetIds(data.projection.widgets) : []
    if (existingIds.length > 0) {
      const regenerating: Record<string, WidgetGenerationStatus> = {}
      existingIds.forEach((id) => (regenerating[id] = 'generating'))
      setWidgetStatus(regenerating)
    }
    setActiveWidgetId(null)
    setAnalysisMessageIndex(0)
    setPhase('analysing')
    awaitingResultRef.current = true

    try {
      await triggerGenerate()
    } catch {
      // useMatterDashboard already captured the error message; `data` still holds
      // whatever we had before this call, since a failed generate() never replaces it.
      awaitingResultRef.current = false
      setPhase(data?.generated ? 'ready' : 'empty')
    }
  }, [data, triggerGenerate, queue])

  // Once the single blocking generate() call resolves, kick off the staged reveal.
  useEffect(() => {
    if (!awaitingResultRef.current || phase !== 'analysing' || !data?.projection) return
    awaitingResultRef.current = false
    runMaterialisation(data.projection.widgets)
  }, [phase, data, runMaterialisation])

  useEffect(() => () => queue.cancel(), [queue])

  const allWidgets = data?.projection?.widgets ?? []
  const overviewWidget = allWidgets.find((w): w is Extract<DashboardWidget, { type: 'overview' }> => w.type === 'overview')
  const otherWidgets = allWidgets.filter((w) => w.type !== 'overview')
  const activeWidgetTitle = activeWidgetId ? allWidgets.find((w) => w.id === activeWidgetId)?.title : undefined

  return {
    loading,
    error,
    phase,
    overviewWidget,
    widgets: otherWidgets,
    citationRegistry: data?.citationRegistry ?? [],
    widgetStatus,
    activeWidgetId,
    statusMessage: activeWidgetTitle ? `Building ${activeWidgetTitle}…` : ANALYSIS_STATUS_MESSAGES[analysisMessageIndex],
    scannerActive: phase === 'analysing' || phase === 'materialising',
    generating: generating || phase === 'analysing' || phase === 'materialising',
    generate,
  }
}
