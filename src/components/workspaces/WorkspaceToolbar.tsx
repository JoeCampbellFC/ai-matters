import { Columns3, RefreshCw, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { ConnectionStatusBadge } from './ConnectionStatusBadge'
import type { ClassificationFieldOption } from '@/types/matterProfile'
import type { Library, McpConnectionState } from '@/types/workspace'

const ALL_LIBRARIES = '__all__'

interface WorkspaceToolbarProps {
  searchTerm: string
  onSearchTermChange: (value: string) => void
  onSubmitSearch: () => void
  onRefresh: () => void
  isRefreshing: boolean
  libraries: Library[]
  libraryId?: string
  onLibraryChange: (libraryId: string | undefined) => void
  connectionState: McpConnectionState
  /** The 16 AI-classified dimensions available as optional extra columns on the Workspaces table. */
  classificationFields: ClassificationFieldOption[]
  selectedFieldIds: string[]
  onSelectedFieldIdsChange: (fieldIds: string[]) => void
}

export function WorkspaceToolbar({
  searchTerm,
  onSearchTermChange,
  onSubmitSearch,
  onRefresh,
  isRefreshing,
  libraries,
  libraryId,
  onLibraryChange,
  connectionState,
  classificationFields,
  selectedFieldIds,
  onSelectedFieldIdsChange,
}: WorkspaceToolbarProps) {
  function toggleField(fieldId: string, checked: boolean) {
    onSelectedFieldIdsChange(checked ? [...selectedFieldIds, fieldId] : selectedFieldIds.filter((id) => id !== fieldId))
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <form
        className="flex flex-1 items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          onSubmitSearch()
        }}
      >
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchTerm}
            onChange={(event) => onSearchTermChange(event.target.value)}
            placeholder="Search workspaces, clients or matters..."
            className="pl-8"
          />
        </div>
        <Button type="submit">Search</Button>
        {libraries.length > 0 && (
          <Select
            value={libraryId ?? ALL_LIBRARIES}
            onValueChange={(value) => onLibraryChange(value === ALL_LIBRARIES ? undefined : value)}
          >
            <SelectTrigger className="w-44">
              <SelectValue placeholder="All libraries" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_LIBRARIES}>All libraries</SelectItem>
              {libraries.map((library) => (
                <SelectItem key={library.id} value={library.id}>
                  {library.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </form>
      <div className="flex items-center gap-2">
        <ConnectionStatusBadge state={connectionState} />
        {classificationFields.length > 0 && (
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm">
                <Columns3 className="size-3.5" />
                Columns
                {selectedFieldIds.length > 0 && <span className="text-muted-foreground">({selectedFieldIds.length})</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-64">
              <p className="px-0.5 text-xs font-medium text-muted-foreground">Show classified metadata columns</p>
              <Separator />
              <div className="flex max-h-80 flex-col gap-2 overflow-y-auto px-0.5 py-1">
                {classificationFields.map((field) => (
                  <div key={field.fieldId} className="flex items-center gap-2">
                    <Checkbox
                      id={`column-${field.fieldId}`}
                      checked={selectedFieldIds.includes(field.fieldId)}
                      onCheckedChange={(checked) => toggleField(field.fieldId, checked === true)}
                    />
                    <Label htmlFor={`column-${field.fieldId}`} className="font-normal">
                      {field.label}
                    </Label>
                  </div>
                ))}
              </div>
            </PopoverContent>
          </Popover>
        )}
        <Button variant="outline" size="sm" onClick={onRefresh} disabled={isRefreshing}>
          <RefreshCw className={isRefreshing ? 'size-3.5 animate-spin' : 'size-3.5'} />
          Refresh
        </Button>
      </div>
    </div>
  )
}
