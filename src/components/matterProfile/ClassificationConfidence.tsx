import { Badge } from '@/components/ui/badge'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import type { ClassificationStatus } from '@/types/matterProfile'

const STATUS_CONFIG: Record<ClassificationStatus, { label: string; className: string }> = {
  pending: {
    label: 'Pending',
    className: 'border-border text-muted-foreground',
  },
  classified: {
    label: 'Classified',
    className: 'border-epiq-good/30 bg-epiq-good/10 text-epiq-good',
  },
  review_recommended: {
    label: 'Review Recommended',
    className: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-400',
  },
  needs_review: {
    label: 'Needs Review',
    className: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-400',
  },
  failed: {
    label: 'Failed',
    className: 'border-destructive/30 bg-destructive/10 text-destructive',
  },
}

export function ClassificationStatusBadge({ status }: { status: ClassificationStatus }) {
  const config = STATUS_CONFIG[status]
  return (
    <Badge variant="outline" className={cn(config.className)}>
      {config.label}
    </Badge>
  )
}

/** Never implies a confidence figure is a correctness guarantee -- just the raw Decisions API value, formatted. */
export function ConfidenceLabel({ confidence }: { confidence: number | null }) {
  if (confidence === null) return <span className="text-muted-foreground">—</span>
  return <span className="tabular-nums">{Math.round(confidence * 100)}%</span>
}

/**
 * High/medium/low tone for a classified value's text -- distinct from
 * ClassificationStatusBadge's styling, which merges review_recommended and
 * needs_review into the same amber (they're both "needs a human look" there).
 * Here the three tiers need to read apart from each other, not just from "classified".
 */
const VALUE_TONE: Record<ClassificationStatus, string> = {
  pending: 'text-muted-foreground',
  classified: 'text-epiq-good',
  review_recommended: 'text-amber-700 dark:text-amber-400',
  needs_review: 'text-epiq-bad',
  failed: 'text-muted-foreground',
}

const CONFIDENCE_TIER_LABEL: Record<ClassificationStatus, string> = {
  pending: 'Not yet classified',
  classified: 'High confidence',
  review_recommended: 'Medium confidence',
  needs_review: 'Low confidence',
  failed: 'Classification failed',
}

/** A classified field's current value, coloured by its confidence tier -- used in the Workspaces list's optional metadata columns. */
export function ClassifiedFieldValue({ label, confidence, status }: { label: string | null; confidence: number | null; status: ClassificationStatus }) {
  if (!label) return <span className="text-muted-foreground">—</span>

  const tierLabel = CONFIDENCE_TIER_LABEL[status]
  const confidencePct = confidence !== null ? ` (${Math.round(confidence * 100)}%)` : ''

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className={cn('font-medium', VALUE_TONE[status])}>{label}</span>
      </TooltipTrigger>
      <TooltipContent>
        {tierLabel}
        {confidencePct}
      </TooltipContent>
    </Tooltip>
  )
}
