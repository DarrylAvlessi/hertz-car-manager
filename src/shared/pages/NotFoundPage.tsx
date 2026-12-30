import { useLayoutEffect, useRef } from "react"
import { Link } from "react-router-dom"
import { ROUTES } from "@/app/routes"
import { gsap } from "gsap"
import {
  MagneticWrap,
  prefersReducedMotion,
} from "@/shared/components/MotionPrimitives"

export default function NotFoundPage() {
  const rootRef = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const el = rootRef.current
    if (!el || prefersReducedMotion()) return

    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".notfound-item",
        { autoAlpha: 0, y: 24 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.6,
          stagger: 0.09,
          ease: "power3.out",
        },
      )
    }, el)

    return () => ctx.revert()
  }, [])

  return (
    <main
      ref={rootRef}
      className="flex min-h-screen flex-col items-center justify-center bg-[#f4f4f1] px-6 text-center"
    >
      <p className="notfound-item text-xs font-extrabold uppercase tracking-[0.2em] text-neutral-500">
        Hertz Bénin · Erreur 404
      </p>
      <h1 className="notfound-item mt-4 text-5xl font-black tracking-tight text-neutral-900">
        Page introuvable
      </h1>
      <p className="notfound-item mt-4 max-w-md text-sm leading-6 text-neutral-600">
        La page demandée n’existe pas ou a été déplacée. Retournez à l’accueil
        ou à votre espace de gestion.
      </p>
      <div className="notfound-item mt-8 flex gap-3">
        <MagneticWrap strength={0.2}>
          <Link
            to={ROUTES.home}
            className="inline-flex items-center bg-[#ffd100] px-5 py-3 text-xs font-extrabold uppercase tracking-wide text-neutral-900 transition-transform hover:-translate-y-0.5"
          >
            Accueil
          </Link>
        </MagneticWrap>
        <MagneticWrap strength={0.2}>
          <Link
            to={ROUTES.dashboard}
            className="inline-flex items-center border border-neutral-300 bg-white px-5 py-3 text-xs font-extrabold uppercase tracking-wide text-neutral-700 transition-colors hover:border-neutral-900"
          >
            Dashboard
          </Link>
        </MagneticWrap>
      </div>
    </main>
  )
}
