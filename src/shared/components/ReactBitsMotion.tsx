import { useEffect, useLayoutEffect, useRef, useState } from "react"
import type { MouseEvent as ReactMouseEvent, ReactNode } from "react"
import { gsap } from "gsap"
import { prefersReducedMotion } from "./MotionPrimitives"

/**
 * React Bits — BlurText
 * Word-by-word GSAP blur + vertical reveal for headings.
 */
export function BlurText({
  text,
  className = "",
  delay = 0,
  stagger = 0.045,
}: {
  text: string
  className?: string
  delay?: number
  stagger?: number
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const words = text.split(" ")

  useLayoutEffect(() => {
    const el = ref.current
    if (!el || prefersReducedMotion()) return

    const spans = el.querySelectorAll(".rb-blur-word")
    if (!spans.length) return

    const ctx = gsap.context(() => {
      gsap.fromTo(
        spans,
        {
          autoAlpha: 0,
          y: 14,
          filter: "blur(8px)",
        },
        {
          autoAlpha: 1,
          y: 0,
          filter: "blur(0px)",
          duration: 0.55,
          delay,
          stagger,
          ease: "power3.out",
          clearProps: "filter,transform",
        },
      )
    }, el)

    return () => ctx.revert()
  }, [text, delay, stagger])

  return (
    <span ref={ref} className={`rb-blur-text ${className}`.trim()}>
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`} className="rb-blur-word">
          {word}
          {idx < words.length - 1 ? "\u00A0" : ""}
        </span>
      ))}
    </span>
  )
}

/**
 * React Bits — ShinyText
 * Metallic / Hertz-gold shimmer sweep across kickers and badges.
 */
export function ShinyText({
  text,
  className = "",
}: {
  text: string
  className?: string
}) {
  return <span className={`rb-shiny-text ${className}`.trim()}>{text}</span>
}

/**
 * React Bits — GlareHover
 * Diagonal specular glare sweep on hover for cards and CTA buttons.
 */
export function GlareHover({
  children,
  className = "",
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div className={`rb-glare-hover ${className}`.trim()}>
      {children}
      <span className="rb-glare-beam" aria-hidden="true" />
    </div>
  )
}

/**
 * React Bits — CountUp
 * Smooth GSAP numeric counter with optional custom formatter.
 */
export function CountUp({
  to,
  duration = 1.1,
  formatter,
  fallback = "—",
}: {
  to: number | null | undefined
  duration?: number
  formatter?: (val: number) => string
  fallback?: string
}) {
  const [val, setVal] = useState(() =>
    to == null ? fallback : formatter ? formatter(to) : String(to),
  )
  const tracker = useRef({ current: 0 })

  useLayoutEffect(() => {
    if (to == null || Number.isNaN(to)) {
      setVal(fallback)
      return
    }
    if (prefersReducedMotion()) {
      setVal(formatter ? formatter(to) : String(to))
      return
    }

    const obj = tracker.current
    const tween = gsap.to(obj, {
      current: to,
      duration,
      ease: "power3.out",
      onUpdate: () => {
        const rounded = Math.round(obj.current)
        setVal(formatter ? formatter(rounded) : String(rounded))
      },
    })

    return () => {
      tween.kill()
    }
  }, [to, duration, formatter, fallback])

  return <>{val}</>
}

/**
 * React Bits — ClickSpark
 * Lightweight canvas particle sparks on click in Hertz Yellow.
 */
export function ClickSpark({
  children,
  sparkColor = "#ffd100",
  sparkCount = 8,
  sparkRadius = 22,
  className = "",
}: {
  children: ReactNode
  sparkColor?: string
  sparkCount?: number
  sparkRadius?: number
  className?: string
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sparksRef = useRef<
    Array<{ x: number; y: number; angle: number; start: number }>
  >([])

  useEffect(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container || prefersReducedMotion()) return

    const resize = () => {
      const rect = container.getBoundingClientRect()
      canvas.width = rect.width
      canvas.height = rect.height
    }
    resize()

    const ro = new ResizeObserver(resize)
    ro.observe(container)

    let rafId = 0
    const duration = 420

    const draw = (now: number) => {
      const ctx = canvas.getContext("2d")
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        sparksRef.current = sparksRef.current.filter((spark) => {
          const elapsed = now - spark.start
          if (elapsed >= duration) return false
          const t = elapsed / duration
          const eased = 1 - Math.pow(1 - t, 3)
          const dist = eased * sparkRadius
          const len = (1 - eased) * 8
          const x1 = spark.x + dist * Math.cos(spark.angle)
          const y1 = spark.y + dist * Math.sin(spark.angle)
          const x2 = spark.x + (dist + len) * Math.cos(spark.angle)
          const y2 = spark.y + (dist + len) * Math.sin(spark.angle)

          ctx.strokeStyle = sparkColor
          ctx.globalAlpha = 1 - t
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(x1, y1)
          ctx.lineTo(x2, y2)
          ctx.stroke()
          return true
        })
      }
      if (sparksRef.current.length > 0) {
        rafId = requestAnimationFrame(draw)
      } else {
        rafId = 0
      }
    }

    const onPointerDown = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      const x = event.clientX - rect.left
      const y = event.clientY - rect.top
      const now = performance.now()
      for (let i = 0; i < sparkCount; i += 1) {
        sparksRef.current.push({
          x,
          y,
          angle: (2 * Math.PI * i) / sparkCount,
          start: now,
        })
      }
      if (!rafId) {
        rafId = requestAnimationFrame(draw)
      }
    }

    container.addEventListener("pointerdown", onPointerDown)
    return () => {
      container.removeEventListener("pointerdown", onPointerDown)
      ro.disconnect()
      if (rafId) cancelAnimationFrame(rafId)
    }
  }, [sparkColor, sparkCount, sparkRadius])

  return (
    <div ref={containerRef} className={`rb-click-spark ${className}`.trim()}>
      <canvas ref={canvasRef} className="rb-click-spark-canvas" aria-hidden="true" />
      {children}
    </div>
  )
}

/**
 * React Bits — AnimatedContent + GSAP Observer for all Dashboard pages.
 * Automatically animates newly rendered table rows, cards, and toolbars
 * across all 19 dashboard routes without altering page business logic.
 */
export function DashboardMotionStage({
  children,
  routeKey,
}: {
  children: ReactNode
  routeKey: string
}) {
  const stageRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const el = stageRef.current
    if (!el || prefersReducedMotion()) return

    const animateBlocks = () => {
      const blocks = el.querySelectorAll(
        ".page-heading, .data-toolbar, .table-filters, .data-card, .report-card, .report-kpi-grid > *, .report-chart-card, .stats-grid > *, .dashboard-grid > *, .recent",
      )
      if (blocks.length) {
        gsap.fromTo(
          blocks,
          { autoAlpha: 0, y: 16 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.45,
            stagger: 0.045,
            ease: "power3.out",
            clearProps: "transform",
            overwrite: "auto",
          },
        )
      }
    }

    animateBlocks()

    const animatedRows = new WeakSet<Element>()
    const animateNewRows = () => {
      const rows = Array.from(el.querySelectorAll("tbody tr")).filter(
        (row) => !animatedRows.has(row),
      )
      if (!rows.length) return
      rows.forEach((row) => animatedRows.add(row))
      gsap.fromTo(
        rows,
        { autoAlpha: 0, y: 8 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.32,
          stagger: 0.02,
          ease: "power2.out",
          clearProps: "transform",
        },
      )
    }

    animateNewRows()

    const observer = new MutationObserver(() => {
      animateNewRows()
    })
    observer.observe(el, { childList: true, subtree: true })

    return () => {
      observer.disconnect()
    }
  }, [routeKey])

  return (
    <div ref={stageRef} className="rb-dashboard-stage">
      {children}
    </div>
  )
}

/**
 * React Bits — TiltedCard
 * Smooth 3D perspective card for dashboard KPIs and panels.
 */
export function TiltedCard({
  children,
  className = "",
  tilt = 4,
}: {
  children: ReactNode
  className?: string
  tilt?: number
}) {
  const ref = useRef<HTMLDivElement>(null)

  const onMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    const el = ref.current
    if (!el || prefersReducedMotion()) return
    const rect = el.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width - 0.5
    const py = (e.clientY - rect.top) / rect.height - 0.5
    gsap.to(el, {
      rotateX: -py * tilt * 2,
      rotateY: px * tilt * 2,
      transformPerspective: 800,
      duration: 0.3,
      ease: "power2.out",
      overwrite: "auto",
    })
  }

  const onLeave = () => {
    const el = ref.current
    if (!el || prefersReducedMotion()) return
    gsap.to(el, {
      rotateX: 0,
      rotateY: 0,
      duration: 0.45,
      ease: "power3.out",
      overwrite: "auto",
    })
  }

  return (
    <div
      ref={ref}
      className={`rb-tilted-card ${className}`.trim()}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
    >
      {children}
    </div>
  )
}
