import { useCallback, useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { DashboardHero } from '@/components/matterDashboard/DashboardHero'
import { DashboardWidgetGrid } from '@/components/matterDashboard/DashboardWidgetGrid'
import { DashboardScannerOverlay } from '@/components/matterDashboard/materialisation/DashboardScannerOverlay'
import { GenerationStatusPill } from '@/components/matterDashboard/materialisation/GenerationStatusPill'
import { MaterialisingWidget } from '@/components/matterDashboard/materialisation/MaterialisingWidget'
import { DocumentsWidget } from '@/components/matterDashboard/widgets/DocumentsWidget'
import { MatterOverviewWidget } from '@/components/matterDashboard/widgets/MatterOverviewWidget'
import { DocumentFocusProvider } from '@/context/DocumentFocusContext'
import { useDashboardGeneration } from '@/hooks/useDashboardGeneration'
import type { WidgetGenerationStatus } from '@/hooks/useMaterialisationQueue'
import type { Workspace } from '@/types/workspace'

/**
 * Full-screen, chrome-free showcase of the AI Dashboard Materialisation
 * experience -- opened in a new tab from "View Dashboard" to demo what a
 * matter dashboard could look like in another product. No sidebar (see
 * App.tsx's CHROMELESS_PATTERN) and no management controls (no Regenerate).
 *
 * The matter metadata, Matter Overview and Documents widgets are included,
 * but deliberately held back (as a blueprint, same as the AI-generated
 * widgets) until the AI widgets finish materialising -- they're mounted
 * immediately so their own independent data (classification fields,
 * iManage documents) loads in the background the whole time, but nothing
 * visually settles until everything can appear together as one "full
 * dashboard" reveal, rather than metadata/documents popping in early while
 * the AI widgets are still being generated.
 *
 * Always re-runs `generate()` on open (`started` gates the first render so
 * nothing flashes an already-settled dashboard before that kicks in) so the
 * construction animation plays every time this tab is opened -- cheap even
 * for an unchanged matter, since the backend returns its cached projection
 * with zero LLM calls when nothing's changed.
 */
export function MatterDashboardPreviewPage() {
  const { id } = useParams<{ id: string }>()
  const workspaceId = id ?? ''
  const [searchParams] = useSearchParams()
  // A fresh tab has an empty WorkspaceCacheContext, so the name/description
  // this page needs ride along in the URL instead (see MatterKnowledgePanel's "View Dashboard" link).
  const workspace: Workspace = {
    id: workspaceId,
    name: searchParams.get('name') || workspaceId,
    matter: searchParams.get('matter') ?? undefined,
    raw: {},
  }

  const { loading, error, phase, overviewWidget, widgets, citationRegistry, widgetStatus, activeWidgetId, statusMessage, scannerActive, generate } =
    useDashboardGeneration(workspaceId)

  const [started, setStarted] = useState(false)
  const beginPreview = useCallback(() => {
    setStarted(true)
    void generate()
  }, [generate])
  useEffect(() => {
    if (loading || started) return
    // Deferred a tick so this is an async callback rather than a setState call
    // synchronous within the effect body (react-hooks/set-state-in-effect).
    const timeoutId = window.setTimeout(beginPreview, 0)
    return () => window.clearTimeout(timeoutId)
  }, [loading, started, beginPreview])

  const showScanner = !started || scannerActive
  // Metadata/Overview/Documents aren't part of the AI generation, so they're
  // never individually "active" -- they simply wait for the same `ready`
  // moment as the rest of the page, all at once.
  const metadataStatus: WidgetGenerationStatus = started && phase === 'ready' ? 'ready' : 'pending'

  return (
    <DocumentFocusProvider>
      <div className="relative min-h-screen bg-background p-6 md:p-10">
        <DashboardScannerOverlay active={showScanner} />

        <div className="relative mx-auto flex max-w-5xl flex-col gap-4">
          {showScanner && (
            <div className="flex justify-center">
              <GenerationStatusPill message={started ? statusMessage : 'Preparing preview…'} />
            </div>
          )}

          {error && (
            <Alert variant="destructive">
              <AlertTitle>Couldn't generate the dashboard</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <MaterialisingWidget title={workspace.name} status={metadataStatus}>
            <DashboardHero workspace={workspace} />
          </MaterialisingWidget>

          <MaterialisingWidget title="Matter Overview" status={metadataStatus}>
            <MatterOverviewWidget matterDescription={workspace.matter} summaryWidget={overviewWidget} citationRegistry={citationRegistry} />
          </MaterialisingWidget>

          <MaterialisingWidget title="Documents" status={metadataStatus}>
            <DocumentsWidget workspaceId={workspaceId} citationRegistry={citationRegistry} />
          </MaterialisingWidget>

          {started && phase !== 'empty' && (
            <DashboardWidgetGrid widgets={widgets} citationRegistry={citationRegistry} widgetStatus={widgetStatus} activeWidgetId={activeWidgetId} />
          )}
        </div>
      </div>
    </DocumentFocusProvider>
  )
}
