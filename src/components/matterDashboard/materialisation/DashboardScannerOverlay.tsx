import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import Scanner from './Scanner'
import { MATERIALISE_EASE } from './constants'

function supportsWebGL2(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2'))
  } catch {
    return false
  }
}

/** Tracks `.dark` on <html> -- the app has the CSS for it but nothing toggles it yet, so this just future-proofs the overlay's colours. */
function useIsDarkTheme(): boolean {
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'))
  useEffect(() => {
    const observer = new MutationObserver(() => setIsDark(document.documentElement.classList.contains('dark')))
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])
  return isDark
}

/**
 * Layer 3's ambient wash: the WebGL Scanner (or a CSS fallback where WebGL2
 * isn't available) faded in/out around the dashboard canvas while generation
 * is in progress. Deliberately ambient only -- it never targets a specific
 * widget; that precise "the AI is working on this one now" cue lives on each
 * MaterialisingWidget's own border glow instead, since the scanner has no
 * imperative "jump to position" API to synchronise against bounding rects.
 */
export function DashboardScannerOverlay({ active }: { active: boolean }) {
  const prefersReducedMotion = useReducedMotion()
  const isDark = useIsDarkTheme()
  const webglOk = useMemo(() => supportsWebGL2(), [])

  return (
    <AnimatePresence>
      {active && !prefersReducedMotion && (
        <motion.div
          key="scanner"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8, ease: MATERIALISE_EASE }}
        >
          {webglOk ? (
            <Scanner
              color1={isDark ? '#475569' : '#c7d2fe'}
              color2={isDark ? '#818cf8' : '#6366f1'}
              color3={isDark ? '#ffffff' : '#312e81'}
              lightMode={!isDark}
              speed={0.3}
              sweepSpeed={0.15}
              sweepWidth={1.6}
              trail={0.65}
              ripple={0.08}
              bandDensity={16}
              glow={0.4}
              colorSpread={0.2}
              scanDirection="vertical"
              scanline={false}
              grain={false}
              mouseInteraction={false}
              clickEffect="none"
              intro={false}
              opacity={0.7}
            />
          ) : (
            <div className="h-full w-full animate-pulse bg-gradient-to-b from-primary/10 via-transparent to-transparent" />
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
