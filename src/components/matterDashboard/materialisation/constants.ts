/** Shared tuning values for the AI Dashboard Materialisation experience. */

/** Spec section 5's easing curve -- used for every materialisation transition. */
export const MATERIALISE_EASE = [0.16, 1, 0.3, 1] as const

/** Duration for a single widget's blueprint -> settled transition. */
export const MATERIALISE_DURATION_S = 0.7

/** Gap between each widget starting its reveal, so they construct in sequence rather than all at once. */
export const MATERIALISE_STAGGER_MS = 240

/** Quick fade used only for a saved dashboard's first paint (never the full scan). */
export const ENTRANCE_DURATION_S = 0.35

/** Rotates while the AI has not yet returned a dashboard composition (Phase 1 -- no real widgets to name yet). */
export const ANALYSIS_STATUS_MESSAGES = [
  'Analysing matter context',
  'Understanding matter structure',
  'Identifying key information',
  'Determining dashboard composition',
] as const

export const ANALYSIS_MESSAGE_INTERVAL_MS = 2200
