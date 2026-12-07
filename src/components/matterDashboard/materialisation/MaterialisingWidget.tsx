import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { cn } from 'cn'
import type { WidgetGenerationStatus } from '@/hooks/useMaterialisationQueue'
import { ENTRANCE_DURATION_S, MATERIALISE_DURATION_S, MATERIALISE_EASE } from './constants'

/**
 * Wraps a single dashboard widget Card. Renders the real Card underneath at
 * all times and, while it isn't settled yet, a "blueprint" scrim on top
 * showing the widget's real title (already known -- the whole projection
 * arrives in one response) with a dashed outline and, when this is the widget
 * currently being targeted, a glowing border and an activity dot. The scrim
 * dissolves into the real content once `status` reaches 'materialising'.
 */
export function MaterialisingWidget({
  status = 'ready',
  isActive = false,
  title,
  children,
}: {
  status?: WidgetGenerationStatus
  isActive?: boolean
  title: string
  children: ReactNode
}) {
  const prefersReducedMotion = useReducedMotion()
  const settled = status === 'ready' || prefersReducedMotion
  const contentVisible = settled || status === 'materialising'
  const showBlueprint = !settled

  return (
    <div className="relative">
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 8, scale: 0.98, filter: 'blur(8px)' }}
        animate={{
          opacity: contentVisible ? 1 : 0,
          y: contentVisible ? 0 : 8,
          scale: contentVisible ? 1 : 0.98,
          filter: contentVisible ? 'blur(0px)' : 'blur(6px)',
        }}
        transition={{ duration: status === 'ready' ? ENTRANCE_DURATION_S : MATERIALISE_DURATION_S, ease: MATERIALISE_EASE }}
      >
        {children}
      </motion.div>

      {showBlueprint && (
        <motion.div
          className={cn(
            'pointer-events-none absolute inset-0 flex flex-col gap-1.5 rounded-xl border border-dashed bg-card/60 px-4 py-3 backdrop-blur-sm transition-shadow duration-500',
            isActive ? 'border-primary/60 shadow-[0_0_0_1px_var(--color-primary),0_0_28px_-6px_var(--color-primary)]' : 'border-border',
          )}
          initial={{ opacity: 1 }}
          animate={{ opacity: status === 'materialising' ? 0 : 1 }}
          transition={{ duration: MATERIALISE_DURATION_S, ease: MATERIALISE_EASE }}
        >
          <span className="text-xs font-medium text-muted-foreground/80">{title}</span>
          {isActive && (
            <span className="inline-flex items-center gap-1.5 text-[11px] text-primary">
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary/60" />
                <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
              </span>
              Generating…
            </span>
          )}
        </motion.div>
      )}
    </div>
  )
}
