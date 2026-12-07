import type { CandidateDocument } from '../../types.js'
import type { ResearchState, ResearchStateUpdate } from '../state.js'
import { emit, emitStage, requireContext, type NodeConfig } from './shared.js'

/** Below this relevance score a candidate isn't worth spending a fetch on. */
const MIN_RELEVANCE = 0.35

/**
 * Pure, deterministic selection: prefers a smaller group of authoritative
 * documents over a larger group of low-quality ones, and never forces the
 * budget cap to be used in full if fewer candidates clear the relevance bar.
 */
export async function selectDocuments(state: ResearchState, config: NodeConfig): Promise<ResearchStateUpdate> {
  emitStage(config, state, 'selecting_documents')

  const { limits } = requireContext(config)

  const alreadySelected = new Set(state.selectedDocumentIds)
  const unhandled = Object.values(state.candidates).filter(
    (c) =>
      c.verifiedBy &&
      c.status !== 'excluded' &&
      c.status !== 'used' &&
      c.status !== 'reviewed' &&
      !alreadySelected.has(c.documentId),
  )
  const eligible = unhandled
    .filter((c) => (c.relevanceScore ?? 0) >= MIN_RELEVANCE)
    .sort((a, b) => (b.relevanceScore ?? 0) - (a.relevanceScore ?? 0))

  const remainingBudget = Math.max(0, limits.maxDocuments - state.budget.documentsFetched - alreadySelected.size)
  const selected = eligible.slice(0, remainingBudget)

  const candidates: Record<string, CandidateDocument> = {}
  for (const doc of selected) {
    candidates[doc.documentId] = { ...doc, status: 'selected' }
    emit(config, { type: 'document_status_changed', documentId: doc.documentId, status: 'selected' })
  }

  emit(config, {
    type: 'activity',
    stage: 'selecting_documents',
    message: `Shortlisted ${selected.length} ${selected.length === 1 ? 'document' : 'documents'}`,
  })

  // Surfaced explicitly rather than only showing up as an empty report later: a scored-but-rejected
  // candidate pool is a very different situation from an empty one (metadata-only ranking came back
  // too conservative, or scored ids didn't match candidates -- see rankCandidates.ts) and is otherwise
  // invisible until "Writing matter summary" quietly produces a report with no evidence.
  if (selected.length === 0 && unhandled.length > 0) {
    const scored = unhandled.filter((c) => c.relevanceScore !== undefined)
    const maxScore = scored.reduce((max, c) => Math.max(max, c.relevanceScore ?? 0), 0)
    emit(config, {
      type: 'activity',
      stage: 'selecting_documents',
      message:
        `None of ${unhandled.length} candidate${unhandled.length === 1 ? '' : 's'} cleared the relevance bar ` +
        `(${scored.length} scored, highest ${maxScore.toFixed(2)} vs. ${MIN_RELEVANCE} required)`,
    })
  }

  return {
    candidates,
    selectedDocumentIds: [...state.selectedDocumentIds, ...selected.map((d) => d.documentId)],
  }
}
