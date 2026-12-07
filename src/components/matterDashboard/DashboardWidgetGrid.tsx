import type { CitationRegistryEntry } from '@/types/research'
import type { DashboardWidget } from '@/types/dashboard'
import type { WidgetGenerationStatus } from '@/hooks/useMaterialisationQueue'
import { TimelineWidget } from './widgets/TimelineWidget'
import { PartiesWidget } from './widgets/PartiesWidget'
import { IssuesWidget } from './widgets/IssuesWidget'
import { OutcomesWidget } from './widgets/OutcomesWidget'
import { CustomWidget } from './widgets/CustomWidget'
import { MaterialisingWidget } from './materialisation/MaterialisingWidget'

/**
 * Dispatches each widget to its renderer by `type` -- an unrecognized type
 * (e.g. a newer schema version) is skipped rather than crashing the page.
 * 'overview' is deliberately not handled here: the page renders it via
 * MatterOverviewWidget instead, combined with the iManage description, so
 * callers must filter it out of `widgets` before passing them in.
 */
export function DashboardWidgetGrid({
  widgets,
  citationRegistry,
  widgetStatus,
  activeWidgetId,
}: {
  widgets: DashboardWidget[]
  citationRegistry: CitationRegistryEntry[]
  widgetStatus?: Record<string, WidgetGenerationStatus>
  activeWidgetId?: string | null
}) {
  const ordered = [...widgets].sort((a, b) => a.order - b.order)

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {ordered.map((widget) => {
        const rendered = (() => {
          switch (widget.type) {
            case 'timeline':
              return <TimelineWidget widget={widget} citationRegistry={citationRegistry} />
            case 'parties':
              return <PartiesWidget widget={widget} citationRegistry={citationRegistry} />
            case 'issues':
              return <IssuesWidget widget={widget} citationRegistry={citationRegistry} />
            case 'outcomes':
              return <OutcomesWidget widget={widget} citationRegistry={citationRegistry} />
            case 'custom':
              return <CustomWidget widget={widget} citationRegistry={citationRegistry} />
            default:
              return null
          }
        })()
        if (!rendered) return null
        return (
          <MaterialisingWidget key={widget.id} title={widget.title} status={widgetStatus?.[widget.id]} isActive={activeWidgetId === widget.id}>
            {rendered}
          </MaterialisingWidget>
        )
      })}
    </div>
  )
}
