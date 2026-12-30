import { useEffect, useLayoutEffect, useRef, useState } from "react"
import type { MouseEvent as ReactMouseEvent, ReactNode } from "react"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"

gsap.registerPlugin(ScrollTrigger)

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

/**
 * Top scroll progress bar driven by page scroll position.
 */
export function ScrollProgressBar() {
  const barRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const bar = barRef.current
    if (!bar || prefersReducedMotion()) return

    const update = () => {
      const doc = document.documentElement
      const max = doc.scrollHeight - window.innerHeight
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
      bar.style.transform = `scaleX(${progress})`
    }

    update()
    window.addEventListener("scroll", update, { passive: true })
    window.addEventListener("resize", update, { passive: true })
    return () => {
      window.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
    }
  }, [])

  return <div ref={barRef} className="motion-scroll-progress" aria-hidden="true" />
}

/**
 * Magnetic hover wrapper for primary CTAs and interactive pills.
 */
export function MagneticWrap({
  children,
  strength = 0.28,
  className = "",
}: {
  children: ReactNode
  strength?: number
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)

  const handleMove = (event: ReactMouseEvent<HTMLDivElement>) => {
    const el = ref.current
    if (!el || prefersReducedMotion()) return
    const rect = el.getBoundingClientRect()
    const dx = (event.clientX - (rect.left + rect.width / 2)) * strength
    const dy = (event.clientY - (rect.top + rect.height / 2)) * strength
    gsap.to(el, {
      x: dx,
      y: dy,
      duration: 0.35,
      ease: "power3.out",
      overwrite: "auto",
    })
  }

  const handleLeave = () => {
    const el = ref.current
    if (!el || prefersReducedMotion()) return
    gsap.to(el, {
      x: 0,
      y: 0,
      duration: 0.55,
      ease: "elastic.out(1, 0.45)",
      overwrite: "auto",
    })
  }

  return (
    <div
      ref={ref}
      className={`motion-magnetic ${className}`.trim()}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
    >
      {children}
    </div>
  )
}

/**
 * Card with subtle 3D tilt and cursor-tracking radial spotlight.
 */
export function SpotlightCard({
  children,
  className = "",
  tiltStrength = 5,
}: {
  children: ReactNode
  className?: string
  tiltStrength?: number
}) {
  const cardRef = useRef<HTMLElement>(null)
  const [coords, setCoords] = useState({ x: 50, y: 50, active: false })

  const handleMove = (event: ReactMouseEvent<HTMLElement>) => {
    const el = cardRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const px = ((event.clientX - rect.left) / rect.width) * 100
    const py = ((event.clientY - rect.top) / rect.height) * 100
    setCoords({ x: px, y: py, active: true })

    if (prefersReducedMotion()) return
    const rx = ((py - 50) / 50) * -tiltStrength
    const ry = ((px - 50) / 50) * tiltStrength
    gsap.to(el, {
      rotateX: rx,
      rotateY: ry,
      transformPerspective: 900,
      duration: 0.35,
      ease: "power2.out",
      overwrite: "auto",
    })
  }

  const handleLeave = () => {
    setCoords((prev) => ({ ...prev, active: false }))
    const el = cardRef.current
    if (!el || prefersReducedMotion()) return
    gsap.to(el, {
      rotateX: 0,
      rotateY: 0,
      duration: 0.55,
      ease: "power3.out",
      overwrite: "auto",
    })
  }

  return (
    <article
      ref={cardRef}
      className={`motion-spotlight-card ${className}`.trim()}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{
        ["--spot-x" as string]: `${coords.x}%`,
        ["--spot-y" as string]: `${coords.y}%`,
        ["--spot-opacity" as string]: coords.active ? "1" : "0",
      }}
    >
      <div className="motion-spotlight-glow" aria-hidden="true" />
      {children}
    </article>
  )
}

/**
 * Smooth GSAP count-up number display.
 */
export function AnimatedCounter({
  value,
  fallback = "—",
  duration = 1.2,
  formatter,
}: {
  value: number | null | undefined
  fallback?: string
  duration?: number
  formatter?: (val: number) => string
}) {
  const [display, setDisplay] = useState<string>(() =>
    value == null ? fallback : formatter ? formatter(value) : String(value),
  )
  const objRef = useRef({ current: 0 })

  useLayoutEffect(() => {
    if (value == null || Number.isNaN(value)) {
      setDisplay(fallback)
      return
    }
    if (prefersReducedMotion()) {
      setDisplay(formatter ? formatter(value) : String(value))
      return
    }

    const state = objRef.current
    const tween = gsap.to(state, {
      current: value,
      duration,
      ease: "power3.out",
      onUpdate: () => {
        const rounded = Math.round(state.current)
        setDisplay(formatter ? formatter(rounded) : String(rounded))
      },
    })

    return () => {
      tween.kill()
    }
  }, [value, fallback, duration, formatter])

  return <>{display}</>
}

/**
 * Infinite horizontal kinetic marquee strip.
 */
export function MarqueeStrip({ items }: { items: string[] }) {
  return (
    <div className="motion-marquee" aria-hidden="true">
      <div className="motion-marquee-track">
        {[0, 1].map((dup) => (
          <div key={dup} className="motion-marquee-group">
            {items.map((item, idx) => (
              <span key={`${dup}-${idx}`} className="motion-marquee-item">
                <i>◆</i>
                {item}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
