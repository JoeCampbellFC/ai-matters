import { BookOpen, CheckCircle2, CircleDot, FileSearch, Loader2, XCircle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { DocumentStatus } from '@/types/research'

const STATE_CONFIG: Record<DocumentStatus, { label: string; icon: typeof CheckCircle2; className: string }> = {
  candidate: {
    label: 'Candidate',
    icon: CircleDot,
    className: 'border-border text-muted-foreground',
  },
  selected: {
    label: 'Selected',
    icon: FileSearch,
    className: 'border-border bg-muted text-muted-foreground',
  },
  reading: {
    label: 'Reading…',
    icon: Loader2,
    // Tech Blue, not an accent colour -- this can appear several times at once in a document
    // list, and the brand reserves "one accent per view" for a single thing that must stand out.
    className: 'border-primary/30 bg-primary/10 text-primary',
  },
  reviewed: {
    label: 'Reviewed',
    icon: BookOpen,
    className: 'border-epiq-good/30 bg-epiq-good/10 text-epiq-good',
  },
  used: {
    label: 'Used in summary',
    icon: CheckCircle2,
    className: 'border-epiq-good/30 bg-epiq-good/10 text-epiq-good',
  },
  excluded: {
    label: 'Excluded',
    icon: XCircle,
    className: 'border-destructive/20 bg-destructive/10 text-destructive',
  },
}

export function DocumentStatusBadge({ status, className }: { status: DocumentStatus; className?: string }) {
  const config = STATE_CONFIG[status]
  const Icon = config.icon
  return (
    <Badge variant="outline" className={cn(config.className, className)}>
      <Icon className={cn('size-3', status === 'reading' && 'animate-spin')} />
      {config.label}
    </Badge>
  )
}
