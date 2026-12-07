import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Loader2, Sparkles } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { DashboardHero } from '@/components/matterDashboard/DashboardHero'
import { DashboardWidgetGrid } from '@/components/matterDashboard/DashboardWidgetGrid'
import { DashboardScannerOverlay } from '@/components/matterDashboard/materialisation/DashboardScannerOverlay'
import { GenerationStatusPill } from '@/components/matterDashboard/materialisation/GenerationStatusPill'
import { MaterialisingWidget } from '@/components/matterDashboard/materialisation/MaterialisingWidget'
import { DocumentsWidget } from '@/components/matterDashboard/widgets/DocumentsWidget'
import { MatterOverviewWidget } from '@/components/matterDashboard/widgets/MatterOverviewWidget'
import { DocumentFocusProvider } from '@/context/DocumentFocusContext'
import { useWorkspaceCache } from '@/context/WorkspaceCacheContext'
import { useDashboardGeneration } from '@/hooks/useDashboardGeneration'

export function MatterDashboardPage() {
  const { id } = useParams<{ id: string }>()
  const { getWorkspace } = useWorkspaceCache()
  const workspace = id ? getWorkspace(id) : undefined
  const workspaceId = id ?? ''
  const {
    loading,
    error,
    phase,
    overviewWidget,
    widgets,
    citationRegistry,
    widgetStatus,
    activeWidgetId,
    statusMessage,
    scannerActive,
    generating,
    generate,
  } = useDashboardGeneration(workspaceId)

  if (!workspace) {
    return (
      <div className="flex flex-col gap-6">
        <Button variant="ghost" size="sm" className="w-fit" asChild>
          <Link to="/workspaces">
            <ArrowLeft className="size-4" />
            Back to Workspaces
          </Link>
        </Button>
        <Card className="mx-auto max-w-lg">
          <CardHeader>
            <CardTitle>Workspace not found</CardTitle>
            <CardDescription>
              This workspace wasn't found in your current session. Go back to Workspaces and select it again.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  return (
    <DocumentFocusProvider>
      <div className="flex flex-col gap-4">
        <Button variant="ghost" size="sm" className="w-fit" asChild>
          <Link to={`/workspaces/${encodeURIComponent(workspaceId)}`}>
            <ArrowLeft className="size-4" />
            Back to {workspace.name}
          </Link>
        </Button>

        <DashboardHero
          workspace={workspace}
          onRegenerate={phase === 'ready' ? () => void generate() : undefined}
          regenerating={generating}
        />

        {error && (
          <Alert variant="destructive">
            <AlertTitle>Couldn't load the dashboard</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="relative flex flex-col gap-4 rounded-2xl">
          <DashboardScannerOverlay active={scannerActive} />

          {scannerActive && (
            <div className="flex justify-center">
              <GenerationStatusPill message={statusMessage} />
            </div>
          )}

          <MaterialisingWidget
            title="Matter Overview"
            status={overviewWidget ? widgetStatus[overviewWidget.id] : 'ready'}
            isActive={Boolean(overviewWidget) && activeWidgetId === overviewWidget?.id}
          >
            <MatterOverviewWidget matterDescription={workspace.matter} summaryWidget={overviewWidget} citationRegistry={citationRegistry} />
          </MaterialisingWidget>

          <DocumentsWidget workspaceId={workspaceId} citationRegistry={citationRegistry} />

          {loading ? (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Skeleton className="h-48" />
              <Skeleton className="h-48" />
            </div>
          ) : phase === 'empty' ? (
            <Card>
              <CardHeader className="items-center text-center">
                <CardTitle>No dashboard yet for this Matter Knowledge File</CardTitle>
                <CardDescription>
                  Generate a structured dashboard from the currently published Matter Knowledge File. This never re-runs research —
                  it only transforms the Markdown that's already there.
                </CardDescription>
                <Button className="mt-2" onClick={() => void generate()} disabled={generating}>
                  {generating ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
                  {generating ? 'Generating…' : 'Generate Dashboard'}
                </Button>
              </CardHeader>
            </Card>
          ) : (
            <DashboardWidgetGrid widgets={widgets} citationRegistry={citationRegistry} widgetStatus={widgetStatus} activeWidgetId={activeWidgetId} />
          )}
        </div>
      </div>
    </DocumentFocusProvider>
  )
}
