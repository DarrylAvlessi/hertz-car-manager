import { useLayoutEffect, useRef, useState } from "react"
import type { FormEvent } from "react"
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom"
import Logo from "@/shared/components/Logo"
import Icon from "@/shared/components/Icon"
import { LOGIN_PHOTO } from "@/shared/data/mockData"
import { ROUTES } from "@/app/routes"
import { useAuth } from "@/features/auth/AuthContext"
import { gsap } from "gsap"
import {
  MagneticWrap,
  prefersReducedMotion,
} from "@/shared/components/MotionPrimitives"

export default function LoginPage() {
  const { isAuthenticated, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [showPassword, setShowPassword] = useState(false)
  const [email, setEmail] = useState("")
  // Some browsers ignore autocomplete="off" on login forms.
  const [emailEditable, setEmailEditable] = useState(false)
  const [password, setPassword] = useState("")
  const [passwordEditable, setPasswordEditable] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const pageRef = useRef<HTMLElement>(null)
  const formRef = useRef<HTMLFormElement>(null)

  useLayoutEffect(() => {
    const el = pageRef.current
    if (!el || prefersReducedMotion()) return

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } })

      tl.fromTo(
        ".login-visual-bg",
        { scale: 1.08 },
        { scale: 1, duration: 1.4, ease: "power2.out" },
      )
        .fromTo(
          ".login-visual-logo",
          { autoAlpha: 0, y: -12 },
          { autoAlpha: 1, y: 0, duration: 0.5 },
          0.1,
        )
        .fromTo(
          ".login-visual-copy > *",
          { autoAlpha: 0, y: 24 },
          { autoAlpha: 1, y: 0, duration: 0.65, stagger: 0.1 },
          0.2,
        )
        .fromTo(
          ".login-accent-bar",
          { scaleX: 0 },
          { scaleX: 1, duration: 0.7, ease: "power3.inOut" },
          0.35,
        )
        .fromTo(
          ".login-panel form > *",
          { autoAlpha: 0, y: 18 },
          { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.07 },
          0.18,
        )
    }, el)

    return () => ctx.revert()
  }, [])

  useLayoutEffect(() => {
    if (!error || !formRef.current || prefersReducedMotion()) return
    gsap.fromTo(
      formRef.current,
      { x: -8 },
      { x: 0, duration: 0.45, ease: "elastic.out(1, 0.3)" },
    )
  }, [error])

  if (isAuthenticated) return <Navigate to={ROUTES.dashboard} replace />

  const submit = (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    setPending(true)
    login(email, password)
      .then(() => {
        const from = (location.state as { from?: string } | null)?.from
        navigate(from ?? ROUTES.dashboard, { replace: true })
      })
      .catch((e: unknown) => {
        setError(e instanceof Error ? e.message : "Connexion impossible")
        setPending(false)
      })
  }

  return (
    <main ref={pageRef} className="login-page motion-login-page">
      <section className="login-visual">
        <div
          className="login-visual-bg"
          style={{
            backgroundImage: `linear-gradient(0deg, rgba(0,0,0,.82), rgba(0,0,0,.18)), url(${LOGIN_PHOTO})`,
          }}
          aria-hidden="true"
        />
        <Link
          to={ROUTES.home}
          className="login-visual-logo"
          aria-label="Retour accueil"
        >
          <Logo light />
        </Link>
        <div className="login-visual-copy">
          <p className="kicker yellow">ESPACE INTERNE · HERTZ BÉNIN</p>
          <h1>
            Pilotez l’activité
            <br />
            avec confiance.
          </h1>
          <div className="login-accent-bar" aria-hidden="true" />
          <p>
            Des données fiables pour des décisions plus rapides et un meilleur
            service client.
          </p>
        </div>
      </section>
      <section className="login-panel">
        <Link
          to={ROUTES.home}
          className="back-home"
          style={{ textDecoration: "none" }}
        >
          ← Retour à l’accueil
        </Link>
        <form ref={formRef} onSubmit={submit} autoComplete="off">
          <p className="kicker">ACCÈS RESPONSABLE</p>
          <h2>Connexion</h2>
          <p>Renseignez vos identifiants pour accéder à votre espace.</p>
          {error && (
            <p className="motion-login-error rounded border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              {error}
            </p>
          )}
          <label>
            <span>Adresse e-mail</span>
            <input
              type="email"
              name="login-email"
              autoComplete="off"
              value={email}
              readOnly={!emailEditable}
              onFocus={(event) => {
                if (!emailEditable) {
                  event.currentTarget.value = ""
                  setEmail("")
                  setEmailEditable(true)
                }
              }}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label>
            <span>Mot de passe</span>
            <div>
              <input
                type={showPassword ? "text" : "password"}
                name="login-password"
                autoComplete="new-password"
                value={password}
                readOnly={!passwordEditable}
                onFocus={(event) => {
                  if (!passwordEditable) {
                    event.currentTarget.value = ""
                    setPassword("")
                    setPasswordEditable(true)
                  }
                }}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "Masquer" : "Afficher"}
              </button>
            </div>
          </label>
          <div className="login-options">
            <label>
              <input type="checkbox" defaultChecked /> Se souvenir de moi
            </label>
            <button type="button">Mot de passe oublié ?</button>
          </div>
          <MagneticWrap strength={0.18} className="w-full">
            <button
              className="primary full motion-btn-sheen"
              type="submit"
              disabled={pending}
            >
              {pending ? "Connexion…" : "Se connecter"} <Icon name="arrow" />
            </button>
          </MagneticWrap>
          <p className="security-note">
            Accès réservé au personnel autorisé de Hertz Bénin.
          </p>
        </form>
      </section>
    </main>
  )
}
