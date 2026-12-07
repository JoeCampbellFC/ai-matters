import { describe, expect, it, vi } from 'vitest'
import { initialBudget } from '../../budget.js'
import type { CandidateDocument } from '../../types.js'
import type { ResearchState } from '../state.js'
import type { NodeConfig } from './shared.js'

const { invoke, getAzureChatModel } = vi.hoisted(() => {
  const invoke = vi.fn()
  const withStructuredOutput = vi.fn(() => ({ invoke }))
  const getAzureChatModel = vi.fn(() => ({ invoke, withStructuredOutput }))
  return { invoke, getAzureChatModel }
})

vi.mock('../../../llm/azureOpenAI.js', () => ({ getAzureChatModel }))
vi.mock('../../skills.js', () => ({ getSkill: vi.fn(async () => undefined) }))

const { rankCandidates } = await import('./rankCandidates.js')

function candidate(overrides: Partial<CandidateDocument> = {}): CandidateDocument {
  return { documentId: 'DOC-1', discoveredVia: ['global_search'], verifiedBy: 'profile_match', status: 'candidate', ...overrides }
}

function state(overrides: Partial<ResearchState> = {}): ResearchState {
  return {
    runId: 'run-1',
    sessionId: 'session-1',
    workspaceId: 'WS-1',
    workspace: { id: 'WS-1', name: 'Acme', raw: {} },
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
    stage: 'ranking_candidates',
    warnings: [],
    ...overrides,
  }
}

function config(events: unknown[] = []): NodeConfig {
  return { configurable: { client: {} as never, tools: [], limits: {} as never }, writer: (chunk) => events.push(chunk) }
}

describe('rankCandidates', () => {
  it('applies the relevance score to the matching candidate', async () => {
    invoke.mockResolvedValueOnce({
      rankings: [{ documentId: 'DOC-1', relevanceScore: 0.8, rationale: 'Core agreement for the matter.' }],
    })

    const update = await rankCandidates(state({ candidates: { 'DOC-1': candidate() } }), config())
    const candidates = update.candidates as Record<string, CandidateDocument>

    expect(candidates['DOC-1']).toMatchObject({ relevanceScore: 0.8, selectionReason: 'Core agreement for the matter.' })
  })

  it('warns when a ranked document id does not match any known candidate instead of silently dropping it', async () => {
    // Observed risk on large batches: the model can return an id that doesn't exactly match any
    // submitted candidate, leaving that document permanently unscored with no visible reason.
    invoke.mockResolvedValueOnce({
      rankings: [
        { documentId: 'DOC-1', relevanceScore: 0.8, rationale: 'Matches.' },
        { documentId: 'DOC-UNKNOWN', relevanceScore: 0.5, rationale: 'Does not match any candidate.' },
      ],
    })

    const events: unknown[] = []
    await rankCandidates(state({ candidates: { 'DOC-1': candidate() } }), config(events))

    const messages = events
      .filter((e): e is { type: string; message: string } => typeof e === 'object' && e !== null && (e as { type?: string }).type === 'activity')
      .map((e) => e.message)
    expect(messages.some((m) => m.includes("1 of 2 ranked document ids didn't match any known candidate"))).toBe(true)
  })

  it('does nothing when every verified candidate is already scored', async () => {
    const update = await rankCandidates(state({ candidates: { 'DOC-1': candidate({ relevanceScore: 0.9 }) } }), config())

    expect(update).toEqual({})
    expect(invoke).not.toHaveBeenCalled()
  })
})
