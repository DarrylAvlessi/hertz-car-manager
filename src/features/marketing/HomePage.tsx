import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import Icon from "@/shared/components/Icon"
import Logo from "@/shared/components/Logo"
import { HERO_SLIDES } from "@/shared/data/mockData"
import { ROUTES } from "@/app/routes"
import { apiFetch } from "@/shared/api/client"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import {
  AnimatedCounter,
  MagneticWrap,
  MarqueeStrip,
  ScrollProgressBar,
  SpotlightCard,
  prefersReducedMotion,
} from "@/shared/components/MotionPrimitives"

gsap.registerPlugin(ScrollTrigger)

const MODULES: Array<[string, string, string, string]> = [
  [
    "01",
    "Locations maîtrisées",
    "Gérez les contrats courte et longue durée, les échéances et les retours depuis un espace unique.",
    "rental",
  ],
  [
    "02",
    "Flotte sous contrôle",
    "Suivez la disponibilité, l’état, les mouvements et l’historique complet de chaque véhicule.",
    "car",
  ],
  [
    "03",
    "Réservations suivies",
    "Enregistrez chaque demande et distinguez immédiatement les réservations abouties ou non abouties.",
    "booking",
  ],
  [
    "04",
    "Décisions éclairées",
    "Analysez le chiffre d’affaires, l’utilisation et la rotation du parc grâce à des indicateurs fiables.",
    "stats",
  ],
]

const MARQUEE_ITEMS = [
  "GESTION DE FLOTTE",
  "SUIVI TEMPS RÉEL",
  "CONTRATS & PROLONGATIONS",
  "HERTZ BÉNIN",
  "PASSAGES GARAGE & RÉPARATIONS",
  "ANALYTIQUE AVANCÉE",
]

const WORKFLOW_STEPS = [
  {
    id: "01",
    label: "Parc & Acquisition",
    title: "Référencement et mouvements du parc",
    description:
      "Chaque véhicule est enregistré par catégorie, modèle et agence avec traçabilité complète des passages au garage, réparations et cessions.",
    metrics: [
      { label: "Traçabilité", value: "100%" },
      { label: "Suivi technique", value: "Temps réel" },
      { label: "Sous-locations", value: "Intégrées" },
    ],
    tag: "PARC AUTOMOBILE",
  },
  {
    id: "02",
    label: "Réservations",
    title: "Qualification instantanée des demandes",
    description:
      "Centralisez chaque demande client, attribuez un commercial et suivez le taux de transformation entre réservations abouties et affaires perdues.",
    metrics: [
      { label: "Attribution", value: "Par agence" },
      { label: "Alertes", value: "Automatiques" },
      { label: "Historique", value: "Complet" },
    ],
    tag: "CYCLE COMMERCIAL",
  },
  {
    id: "03",
    label: "Locations & Contrats",
    title: "Exécution fluide des contrats actifs",
    description:
      "Pilotez les départs, retours, prolongations et contraventions depuis une interface unifiée avec alertes d’échéance automatisées.",
    metrics: [
      { label: "Prolongations", value: "1 clic" },
      { label: "Échéances", value: "Notifiées" },
      { label: "Export", value: "Excel / CSV" },
    ],
    tag: "OPÉRATIONS",
  },
  {
    id: "04",
    label: "Performance",
    title: "Tableaux de bord et rentabilité",
    description:
      "Visualisez l’évolution du chiffre d’affaires, le taux d’occupation de la flotte et les performances par centre ou commercial.",
    metrics: [
      { label: "Indicateurs", value: "Consolidés" },
      { label: "Rapports", value: "Multi-critères" },
      { label: "Accès", value: "Sécurisé" },
    ],
    tag: "ANALYTIQUE",
  },
] as const

export default function HomePage() {
  const [vehiclesTotal, setVehiclesTotal] = useState<number | null>(null)
  const [scrolled, setScrolled] = useState(false)
  const [activeStep, setActiveStep] = useState(0)
  const [activeSlide, setActiveSlide] = useState(0)
  const mainRef = useRef<HTMLElement>(null)
  const previewCardRef = useRef<HTMLDivElement>(null)
  const slideRefs = useRef<Array<HTMLDivElement | null>>([])
  const slideProgressRef = useRef<HTMLSpanElement | null>(null)

  useEffect(() => {
    let active = true
    apiFetch<{ vehiclesTotal: number }>("/api/public/metrics")
      .then((metrics) => {
        if (active) setVehiclesTotal(metrics.vehiclesTotal)
      })
      .catch(() => {
        if (active) setVehiclesTotal(null)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  // Auto-advance hero carousel
  useEffect(() => {
    const intervalMs = 5500
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length)
    }, intervalMs)
    return () => window.clearInterval(timer)
  }, [activeSlide])

  // GSAP transition when activeSlide changes
  useLayoutEffect(() => {
    const slides = slideRefs.current
    const current = slides[activeSlide]
    if (!current) return

    if (prefersReducedMotion()) {
      slides.forEach((slide, idx) => {
        if (!slide) return
        slide.style.opacity = idx === activeSlide ? "1" : "0"
      })
      return
    }

    const ctx = gsap.context(() => {
      slides.forEach((slide, idx) => {
        if (!slide) return
        if (idx === activeSlide) {
          gsap.set(slide, { zIndex: 1 })
          gsap.fromTo(
            slide,
            { autoAlpha: 0, scale: 1.09, xPercent: 2 },
            {
              autoAlpha: 1,
              scale: 1.01,
              xPercent: 0,
              duration: 1.35,
              ease: "power2.out",
              overwrite: "auto",
            },
          )
        } else {
          gsap.set(slide, { zIndex: 0 })
          gsap.to(slide, {
            autoAlpha: 0,
            duration: 0.9,
            ease: "power2.inOut",
            overwrite: "auto",
          })
        }
      })

      if (slideProgressRef.current) {
        gsap.fromTo(
          slideProgressRef.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 5.5,
            ease: "none",
            overwrite: "auto",
          },
        )
      }

      gsap.fromTo(
        ".hero-slide-caption",
        { autoAlpha: 0, y: 10 },
        { autoAlpha: 1, y: 0, duration: 0.5, ease: "power2.out", overwrite: "auto" },
      )
    }, mainRef)

    return () => ctx.revert()
  }, [activeSlide])

  useLayoutEffect(() => {
    const el = mainRef.current
    if (!el || prefersReducedMotion()) return

    const ctx = gsap.context(() => {
      // Hero kinetic entrance timeline
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } })

      tl.fromTo(
        ".hero-pill",
        { autoAlpha: 0, y: 16 },
        { autoAlpha: 1, y: 0, duration: 0.55 },
      )
        .fromTo(
          ".hero-line-inner",
          { yPercent: 110, autoAlpha: 0 },
          { yPercent: 0, autoAlpha: 1, duration: 0.75, stagger: 0.12 },
          "-=0.3",
        )
        .fromTo(
          ".hero-lead",
          { autoAlpha: 0, y: 20 },
          { autoAlpha: 1, y: 0, duration: 0.6 },
          "-=0.4",
        )
        .fromTo(
          ".hero-actions",
          { autoAlpha: 0, y: 18 },
          { autoAlpha: 1, y: 0, duration: 0.55 },
          "-=0.35",
        )
        .fromTo(
          ".hero-metric",
          { autoAlpha: 0, x: 48, scale: 0.96 },
          { autoAlpha: 1, x: 0, scale: 1, duration: 0.7 },
          "-=0.5",
        )
        .fromTo(
          ".hero-scroll-cue",
          { autoAlpha: 0, y: -10 },
          { autoAlpha: 1, y: 0, duration: 0.5 },
          "-=0.3",
        )

      // Subtle hero parallax on scroll
      gsap.to(".home-photo-stack", {
        yPercent: 14,
        ease: "none",
        scrollTrigger: {
          trigger: ".home-hero",
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      })

      // Intro section reveal
      gsap.fromTo(
        ".home-intro > *",
        { autoAlpha: 0, y: 32 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.75,
          stagger: 0.15,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".home-intro",
            start: "top 82%",
            once: true,
          },
        },
      )

      // Module spotlight cards stagger
      gsap.fromTo(
        ".module-cards article",
        { autoAlpha: 0, y: 36 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.65,
          stagger: 0.1,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: ".module-cards",
            start: "top 82%",
            once: true,
          },
        },
      )

      // Workflow showcase reveal
      gsap.fromTo(
        ".motion-workflow-section .motion-reveal",
        { autoAlpha: 0, y: 30 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.7,
          stagger: 0.12,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".motion-workflow-section",
            start: "top 80%",
            once: true,
          },
        },
      )

      // Dark CTA reveal
      gsap.fromTo(
        ".home-cta > *",
        { autoAlpha: 0, y: 28 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.7,
          stagger: 0.14,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".home-cta",
            start: "top 85%",
            once: true,
          },
        },
      )
    }, el)

    return () => ctx.revert()
  }, [])

  // Animate workflow preview card when switching active step
  useLayoutEffect(() => {
    const card = previewCardRef.current
    if (!card || prefersReducedMotion()) return
    gsap.fromTo(
      card,
      { autoAlpha: 0.25, y: 12, scale: 0.985 },
      { autoAlpha: 1, y: 0, scale: 1, duration: 0.42, ease: "power2.out" },
    )
  }, [activeStep])

  const currentStep = WORKFLOW_STEPS[activeStep]!

  return (
    <main ref={mainRef} className="motion-home">
      <ScrollProgressBar />

      <header className={`public-header ${scrolled ? "is-scrolled" : ""}`}>
        <Link to={ROUTES.home} className="logo-button" aria-label="Accueil">
          <Logo />
        </Link>
        <nav>
          <button
            type="button"
            className="active"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          >
            Accueil
          </button>
          <MagneticWrap strength={0.2}>
            <Link
              to={ROUTES.login}
              className="login-link"
              style={{ textDecoration: "none", color: "inherit" }}
            >
              Espace responsable <Icon name="arrow" size={17} />
            </Link>
          </MagneticWrap>
        </nav>
      </header>

      <section className="home-hero">
        <div className="home-photo-stack" aria-hidden="true">
          {HERO_SLIDES.map((slide, idx) => (
            <div
              key={slide.url + idx}
              ref={(node) => {
                slideRefs.current[idx] = node
              }}
              className={`home-photo hero-slide ${idx === activeSlide ? "is-active" : ""}`}
              style={{ backgroundImage: `url(${slide.url})` }}
            />
          ))}
        </div>
        <div className="home-overlay" />
        <div className="hero-grid-overlay" aria-hidden="true" />

        <div className="hero-copy">
          <div className="hero-pill">
            <span className="hero-pill-dot" aria-hidden="true" />
            <span>GESTION DE LOCATION AUTOMOBILE · HERTZ BÉNIN</span>
          </div>

          <h1>
            <span className="hero-line">
              <span className="hero-line-inner">Toute votre activité.</span>
            </span>
            <span className="hero-line">
              <span className="hero-line-inner">
                <em>Une seule plateforme.</em>
              </span>
            </span>
          </h1>

          <p className="hero-lead">
            Une solution centralisée pour piloter les véhicules, les locations,
            les réservations, les clients et les performances de Hertz Bénin.
          </p>

          <div className="hero-actions">
            <MagneticWrap strength={0.22}>
              <Link
                to={ROUTES.login}
                className="primary motion-btn-sheen"
                style={{ textDecoration: "none" }}
              >
                Accéder à l’espace de gestion <Icon name="arrow" />
              </Link>
            </MagneticWrap>
            <a href="#plateforme" className="hero-ghost-link">
              Explorer les modules
            </a>
          </div>
        </div>

        <div className="hero-metric">
          <strong>
            <AnimatedCounter value={vehiclesTotal} fallback="—" duration={1.4} />
          </strong>
          <span>
            véhicules suivis
            <br />
            en temps réel
          </span>
        </div>

        <a
          href="#plateforme"
          className="hero-scroll-cue"
          aria-label="Défiler vers les modules"
        >
          <span className="hero-scroll-line" aria-hidden="true" />
          <span>DÉFILER</span>
        </a>

        <div className="hero-slider-controls" aria-label="Contrôles du carrousel">
          <div className="hero-slide-caption">
            <small>{HERO_SLIDES[activeSlide]!.category}</small>
            <span>{HERO_SLIDES[activeSlide]!.label}</span>
          </div>
          <div className="hero-slider-bar">
            {HERO_SLIDES.map((slide, idx) => {
              const isActive = idx === activeSlide
              return (
                <button
                  key={slide.label}
                  type="button"
                  className={`hero-slider-dot ${isActive ? "is-active" : ""}`}
                  aria-label={`Afficher l’image ${idx + 1} : ${slide.label}`}
                  aria-current={isActive ? "true" : undefined}
                  onClick={() => setActiveSlide(idx)}
                >
                  <span className="hero-slider-num">0{idx + 1}</span>
                  <span className="hero-slider-track">
                    {isActive && (
                      <span
                        ref={slideProgressRef}
                        className="hero-slider-fill"
                      />
                    )}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </section>

      <MarqueeStrip items={MARQUEE_ITEMS} />

      <section id="plateforme" className="home-intro">
        <div>
          <p className="kicker">UNE VISION À 360°</p>
          <h2>
            Gérez mieux.
            <br />
            Servez plus vite.
          </h2>
        </div>
        <p>
          De l’acquisition d’un véhicule à sa cession, chaque opération est
          enregistrée, accessible et exploitable par les responsables autorisés.
        </p>
      </section>

      <section className="module-cards">
        {MODULES.map(([n, title, text, icon]) => (
          <SpotlightCard key={n}>
            <span>{n}</span>
            <div className="feature-icon">
              <Icon name={icon} />
            </div>
            <h3>{title}</h3>
            <p>{text}</p>
          </SpotlightCard>
        ))}
      </section>

      <section className="motion-workflow-section">
        <div className="motion-workflow-header motion-reveal">
          <div>
            <p className="kicker yellow">ARCHITECTURE OPÉRATIONNELLE</p>
            <h2>Un flux continu, de l’agence à l’analytique.</h2>
          </div>
          <p className="motion-workflow-sub">
            Sélectionnez une étape pour visualiser comment la plateforme
            orchestre vos opérations quotidiennes.
          </p>
        </div>

        <div className="motion-workflow-grid motion-reveal">
          <div className="motion-workflow-tabs" role="tablist" aria-label="Étapes opérationnelles">
            {WORKFLOW_STEPS.map((step, index) => {
              const isActive = index === activeStep
              return (
                <button
                  key={step.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`motion-workflow-tab ${isActive ? "is-active" : ""}`}
                  onClick={() => setActiveStep(index)}
                >
                  <span className="motion-tab-num">{step.id}</span>
                  <div>
                    <strong>{step.label}</strong>
                    <small>{step.tag}</small>
                  </div>
                  <span className="motion-tab-arrow" aria-hidden="true">
                    →
                  </span>
                </button>
              )
            })}
          </div>

          <div
            ref={previewCardRef}
            className="motion-workflow-preview"
            role="tabpanel"
          >
            <div className="motion-preview-top">
              <span className="motion-preview-badge">
                <i aria-hidden="true" /> {currentStep.tag}
              </span>
              <span className="motion-preview-step">{currentStep.id} / 04</span>
            </div>
            <h3>{currentStep.title}</h3>
            <p>{currentStep.description}</p>
            <div className="motion-preview-metrics">
              {currentStep.metrics.map((metric) => (
                <div key={metric.label} className="motion-preview-metric">
                  <small>{metric.label}</small>
                  <strong>{metric.value}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="home-cta">
        <div className="home-cta-glow" aria-hidden="true" />
        <div>
          <p className="kicker yellow">HERTZ MANAGEMENT</p>
          <h2>
            La fiabilité au cœur
            <br />
            de chaque opération.
          </h2>
        </div>
        <MagneticWrap strength={0.22}>
          <Link
            to={ROUTES.login}
            className="home-cta-btn"
            style={{
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: "50px",
              padding: "17px 20px",
              border: "1px solid #555",
              background: "transparent",
              color: "white",
              fontSize: "11px",
              fontWeight: "bold",
              textTransform: "uppercase",
            }}
          >
            Se connecter <Icon name="arrow" />
          </Link>
        </MagneticWrap>
      </section>

      <footer className="public-footer">
        <Logo light />
        <p>
          Solution interne de gestion des activités de location Hertz Bénin.
        </p>
        <span>© 2026 Hertz Bénin · Accès sécurisé</span>
      </footer>
    </main>
  )
}
