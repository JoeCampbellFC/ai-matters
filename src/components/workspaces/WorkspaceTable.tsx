import { useMemo, useState } from 'react'
import { AlertCircle, ArrowDown, ArrowUp, ArrowUpDown, CheckCircle2, ExternalLink, FolderOpen, Inbox, Loader2, Sparkles, XCircle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { ClassifiedFieldValue } from '@/components/matterProfile/ClassificationConfidence'
import { useMcpStatus } from '@/hooks/useMcpConnection'
import type { BulkGenerationStatus } from '@/hooks/useBulkMatterGeneration'
import { buildImanageWorkspaceUrl } from '@/lib/imanageUrl'
import type { ClassificationFieldOption, MatterSummary } from '@/types/matterProfile'
import type { Workspace } from '@/types/workspace'

const GENERATION_STATUS_LABEL: Record<BulkGenerationStatus, string> = {
  starting: 'Starting…',
  started: 'Generating…',
  already_running: 'Generating…',
  complete: 'Complete',
  error: 'Failed',
}

type SortKey = 'name' | 'client' | 'matter' | 'owner' | 'lastModified'

interface Column {
  key: SortKey
  label: string
  show: (workspaces: Workspace[]) => boolean
}

const COLUMNS: Column[] = [
  { key: 'name', label: 'Workspace', show: () => true },
  { key: 'client', label: 'Client', show: (ws) => ws.some((w) => w.client) },
  { key: 'matter', label: 'Matter', show: (ws) => ws.some((w) => w.matter) },
  { key: 'owner', label: 'Owner', show: (ws) => ws.some((w) => w.owner) },
  { key: 'lastModified', label: 'Last Modified', show: (ws) => ws.some((w) => w.lastModified) },
]

interface WorkspaceTableProps {
  workspaces: Workspace[]
  isLoading: boolean
  isError: boolean
  errorMessage?: string
  selectedId?: string
  onSelect: (workspace: Workspace) => void
  emptyTitle: string
  emptyDescription: string
  /** Keyed by workspaceId -- persisted Phase 4 "already analysed" status, batch-fetched by the caller. Omitted columns render only once at least one row has a summary. */
  matterSummaries?: Map<string, MatterSummary>
  /** Classification fields the user picked in the Columns popover -- rendered as extra metadata columns, in this order. */
  selectedFields?: ClassificationFieldOption[]
  /** Starts a Matter Summary + classification run for every selected workspace -- omit to hide bulk selection entirely. */
  onGenerateSelected?: (workspaces: Workspace[]) => void
  /** True while a bulk generate request is in flight -- disables the trigger button to prevent duplicate submissions. */
  isGenerating?: boolean
  /** Keyed by workspaceId -- the outcome of the most recent bulk-generate attempt for that row, if any. Persists across selection changes. */
  generationStatus?: Record<string, BulkGenerationStatus>
}

export function WorkspaceTable({
  workspaces,
  isLoading,
  isError,
  errorMessage,
  selectedId,
  onSelect,
  emptyTitle,
  emptyDescription,
  matterSummaries,
  selectedFields = [],
  onGenerateSelected,
  isGenerating = false,
  generationStatus,
}: WorkspaceTableProps) {
  const showMatterColumn = Boolean(matterSummaries?.size)
  const canSelect = Boolean(onGenerateSelected)
  const [sort, setSort] = useState<{ key: SortKey; direction: 'asc' | 'desc' } | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const { data: mcpStatus } = useMcpStatus()

  const visibleColumns = useMemo(() => COLUMNS.filter((column) => column.show(workspaces)), [workspaces])

  const sortedWorkspaces = useMemo(() => {
    if (!sort) return workspaces
    const { key, direction } = sort
    const factor = direction === 'asc' ? 1 : -1
    return [...workspaces].sort((a, b) => {
      const aValue = a[key] ?? ''
      const bValue = b[key] ?? ''
      if (!aValue && !bValue) return 0
      if (!aValue) return 1
      if (!bValue) return -1
      return factor * aValue.localeCompare(bValue)
    })
  }, [workspaces, sort])

  function toggleSort(key: SortKey) {
    setSort((current) => {
      if (current?.key !== key) return { key, direction: 'asc' }
      if (current.direction === 'asc') return { key, direction: 'desc' }
      return null
    })
  }

  function toggleRowSelected(id: string, checked: boolean) {
    setSelectedIds((current) => {
      const next = new Set(current)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })
  }

  const allSelected = sortedWorkspaces.length > 0 && sortedWorkspaces.every((w) => selectedIds.has(w.id))
  const someSelected = sortedWorkspaces.some((w) => selectedIds.has(w.id))

  function toggleSelectAll(checked: boolean) {
    setSelectedIds(checked ? new Set(sortedWorkspaces.map((w) => w.id)) : new Set())
  }

  function handleGenerateSelected() {
    const selected = sortedWorkspaces.filter((w) => selectedIds.has(w.id))
    onGenerateSelected?.(selected)
  }

  if (isError) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="size-4" />
        <AlertTitle>Couldn't load workspaces</AlertTitle>
        <AlertDescription>{errorMessage ?? 'An unexpected error occurred. Please try again.'}</AlertDescription>
      </Alert>
    )
  }

  if (isLoading) {
    return (
      <div className="rounded-lg border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              {canSelect && <TableHead className="w-10" />}
              {COLUMNS.map((column) => (
                <TableHead key={column.key}>{column.label}</TableHead>
              ))}
              {selectedFields.map((field) => (
                <TableHead key={field.fieldId}>{field.label}</TableHead>
              ))}
              {showMatterColumn && <TableHead>Knowledge</TableHead>}
              <TableHead className="w-36" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 6 }).map((_, index) => (
              <TableRow key={index}>
                {canSelect && (
                  <TableCell>
                    <Skeleton className="size-4" />
                  </TableCell>
                )}
                {COLUMNS.map((column) => (
                  <TableCell key={column.key}>
                    <Skeleton className="h-4 w-32" />
                  </TableCell>
                ))}
                {selectedFields.map((field) => (
                  <TableCell key={field.fieldId}>
                    <Skeleton className="h-4 w-24" />
                  </TableCell>
                ))}
                {showMatterColumn && (
                  <TableCell>
                    <Skeleton className="h-4 w-20" />
                  </TableCell>
                )}
                <TableCell>
                  <Skeleton className="h-7 w-16" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    )
  }

  if (workspaces.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border py-16 text-center">
        <Inbox className="size-8 text-muted-foreground" />
        <p className="text-sm font-medium text-foreground">{emptyTitle}</p>
        <p className="max-w-sm text-sm text-muted-foreground">{emptyDescription}</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      {canSelect && someSelected && (
        <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/40 px-4 py-2">
          <span className="text-sm font-medium text-foreground">{selectedIds.size} selected</span>
          <Button variant="outline" size="sm" onClick={() => setSelectedIds(new Set())}>
            Clear
          </Button>
          <Button size="sm" className="ml-auto" onClick={handleGenerateSelected} disabled={isGenerating}>
            {isGenerating ? <Loader2 className="size-3.5 animate-spin" /> : <Sparkles className="size-3.5" />}
            Generate Matter Summaries
          </Button>
        </div>
      )}

      <div className="rounded-lg border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            {canSelect && (
              <TableHead className="w-10">
                <Checkbox
                  checked={allSelected ? true : someSelected ? 'indeterminate' : false}
                  onCheckedChange={(checked) => toggleSelectAll(checked === true)}
                  aria-label="Select all workspaces"
                />
              </TableHead>
            )}
            {visibleColumns.map((column) => (
              <TableHead key={column.key}>
                <button
                  type="button"
                  onClick={() => toggleSort(column.key)}
                  className="inline-flex items-center gap-1 font-medium hover:text-foreground"
                >
                  {column.label}
                  {sort?.key === column.key ? (
                    sort.direction === 'asc' ? (
                      <ArrowUp className="size-3.5" />
                    ) : (
                      <ArrowDown className="size-3.5" />
                    )
                  ) : (
                    <ArrowUpDown className="size-3.5 text-muted-foreground/50" />
                  )}
                </button>
              </TableHead>
            ))}
            {selectedFields.map((field) => (
              <TableHead key={field.fieldId}>{field.label}</TableHead>
            ))}
            {showMatterColumn && <TableHead>Knowledge</TableHead>}
            <TableHead className="w-36">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedWorkspaces.map((workspace) => (
            <TableRow
              key={workspace.id}
              data-state={selectedId === workspace.id ? 'selected' : undefined}
              className="cursor-pointer"
              onClick={() => onSelect(workspace)}
            >
              {canSelect && (
                <TableCell onClick={(event) => event.stopPropagation()}>
                  <Checkbox
                    checked={selectedIds.has(workspace.id)}
                    onCheckedChange={(checked) => toggleRowSelected(workspace.id, checked === true)}
                    aria-label={`Select ${workspace.name}`}
                  />
                </TableCell>
              )}
              {visibleColumns.map((column) => (
                <TableCell key={column.key} className={column.key === 'name' ? 'font-medium text-foreground' : 'text-muted-foreground'}>
                  {workspace[column.key] ?? '—'}
                </TableCell>
              ))}
              {selectedFields.map((field) => {
                const fieldSummary = matterSummaries?.get(workspace.id)?.fields.find((f) => f.fieldId === field.fieldId)
                return (
                  <TableCell key={field.fieldId}>
                    <ClassifiedFieldValue
                      label={fieldSummary?.label ?? null}
                      confidence={fieldSummary?.confidence ?? null}
                      status={fieldSummary?.status ?? 'pending'}
                    />
                  </TableCell>
                )
              })}
              {showMatterColumn && (
                <TableCell>
                  {matterSummaries?.get(workspace.id) ? (
                    <Badge variant="outline">{matterSummaries.get(workspace.id)!.hasKnowledge ? 'Generated' : 'Not Generated'}</Badge>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </TableCell>
              )}
              <TableCell>
                <div className="flex items-center justify-end gap-1.5">
                  {(() => {
                    const rowStatus = generationStatus?.[workspace.id]
                    if (!rowStatus) return null
                    const isInProgress = rowStatus === 'starting' || rowStatus === 'started' || rowStatus === 'already_running'
                    return (
                      <Badge variant={rowStatus === 'error' ? 'destructive' : 'outline'} className="gap-1">
                        {isInProgress && <Loader2 className="size-3 animate-spin" />}
                        {rowStatus === 'complete' && <CheckCircle2 className="size-3" />}
                        {rowStatus === 'error' && <XCircle className="size-3" />}
                        {GENERATION_STATUS_LABEL[rowStatus]}
                      </Badge>
                    )
                  })()}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(event) => {
                      event.stopPropagation()
                      onSelect(workspace)
                    }}
                  >
                    <FolderOpen className="size-3.5" />
                    Open
                  </Button>
                  {(() => {
                    const imanageUrl = buildImanageWorkspaceUrl(mcpStatus?.environment, workspace.id)
                    if (!imanageUrl) return null
                    return (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="outline" size="icon-sm" asChild onClick={(event) => event.stopPropagation()}>
                            <a href={imanageUrl} target="_blank" rel="noopener noreferrer">
                              <ExternalLink className="size-3.5" />
                              <span className="sr-only">Open in iManage</span>
                            </a>
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Open in iManage</TooltipContent>
                      </Tooltip>
                    )
                  })()}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      </div>
    </div>
  )
}
