import { describe, expect, it } from 'vitest'
import { initialBudget } from '../../budget.js'
import type { BudgetLimits } from '../../budget.js'
import type { CandidateDocument } from '../../types.js'
import type { ResearchState } from '../state.js'
import { selectDocuments } from './selectDocuments.js'
import type { NodeConfig } from './shared.js'

const GENEROUS_LIMITS: BudgetLimits = {
  maxIterations: 3,
  maxDocuments: 40,
  maxDurationMs: 60_000,
  maxLlmCalls: 60,
  maxMcpCalls: 300,
}

function candidate(overrides: Partial<CandidateDocument> = {}): CandidateDocument {
  return { documentId: 'DOC-1', discoveredVia: ['global_search'], verifiedBy: 'profile_match', status: 'candidate', ...overrides }
}

function state(overrides: Partial<ResearchState> = {}): ResearchState {
  return {
    runId: 'run-1',
    sessionId: 'session-1',
    workspaceId: 'WS-1',
    workspace: undefined,
    workspaceDocumentIds: new Set(),
    workspaceDocumentIdsComplete: false,
    skill: undefined,
    searchPlans: [],
    candidates: {},
    selectedDocumentIds: [],
    evidence: [],
    coverage: undefined,
    outline: undefined,
    citationRegistry: [],
    sectionMarkdown: [],
    markdown: undefined,
    budget: initialBudget(),
    status: 'running',
    stage: 'selecting_documents',
    warnings: [],
    ...overrides,
  }
}

function config(events: unknown[] = []): NodeConfig {
  return { configurable: { client: {} as never, tools: [], limits: GENEROUS_LIMITS }, writer: (chunk) => events.push(chunk) }
}

function activityMessages(events: unknown[]): string[] {
  return events
    .filter((e): e is { type: string; message: string } => typeof e === 'object' && e !== null && (e as { type?: string }).type === 'activity')
    .map((e) => e.message)
}

describe('selectDocuments', () => {
  it('shortlists candidates clearing the relevance bar, highest score first', async () => {
    const update = await selectDocuments(
      state({
        candidates: {
          'DOC-LOW': candidate({ documentId: 'DOC-LOW', relevanceScore: 0.4 }),
          'DOC-HIGH': candidate({ documentId: 'DOC-HIGH', relevanceScore: 0.9 }),
        },
      }),
      config(),
    )

    expect(update.selectedDocumentIds).toEqual(['DOC-HIGH', 'DOC-LOW'])
  })

  it('warns when candidates exist but none clear the relevance bar, instead of failing silently', async () => {
    // This is the exact shape that otherwise produces a report with no evidence at all --
    // readAndExtract has nothing to read and nothing downstream ever explains why.
    const events: unknown[] = []
    const update = await selectDocuments(
      state({
        candidates: {
          'DOC-1': candidate({ documentId: 'DOC-1', relevanceScore: 0.2 }),
          'DOC-2': candidate({ documentId: 'DOC-2', relevanceScore: 0.3 }),
        },
      }),
      config(events),
    )

    expect(update.selectedDocumentIds).toEqual([])
    const messages = activityMessages(events)
    expect(messages.some((m) => m.includes('None of 2 candidates cleared the relevance bar') && m.includes('highest 0.30'))).toBe(true)
  })

  it('does not warn when there was simply nothing new to consider', async () => {
    const events: unknown[] = []
    await selectDocuments(state({ candidates: {} }), config(events))

    const messages = activityMessages(events)
    expect(messages.some((m) => m.includes('cleared the relevance bar'))).toBe(false)
  })
})
