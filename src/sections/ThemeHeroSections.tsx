import { useEffect, useState } from 'react'
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { z } from 'zod'
import { useText } from '../core/i18n/useText'
import { useStore } from '../context/StoreContext'
import { resolveDestination } from '../core/routing/links'
import { engineLinkSchema, type EngineSection } from '../core/config/contracts'
import { StoreLink } from '../components/Shared'
import { TypedLink } from './ExtraSections'

type SlideItem = {
  id: string
  eyebrow?: string
  title: string
  description?: string
  image: string
  imageAlt?: string
  badge?: string
  cta?: z.infer<typeof engineLinkSchema>
  secondaryCta?: z.infer<typeof engineLinkSchema>
}

export function SlideshowSection({ section }: { section: EngineSection }) {
  const t = useText()
  const slides = (section.slides as SlideItem[]) ?? []
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const autoplay = section.autoplay !== false
  const intervalMs = typeof section.intervalMs === 'number' ? section.intervalMs : 5500
  const height = String(section.height ?? 'standard')

  useEffect(() => {
    if (!autoplay || paused || slides.length <= 1) return
    const timer = window.setInterval(() => {
      setActive((prev) => (prev + 1) % slides.length)
    }, intervalMs)
    return () => window.clearInterval(timer)
  }, [autoplay, paused, slides.length, intervalMs])

  if (!slides.length) return null
  const current = slides[active % slides.length]

  return (
    <section
      className={`page-width engine-content engine-slideshow engine-slideshow--${height}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label={current.title}
    >
      <div className="slideshow-stage">
        <img
          src={current.image}
          alt={current.imageAlt || current.title}
          className="slideshow-bg"
          width="1400"
          height="640"
        />
        <div className="slideshow-scrim" />
        <div className="slideshow-content">
          {current.badge && <span className="slideshow-badge">{current.badge}</span>}
          {current.eyebrow && <span className="eyebrow">{current.eyebrow}</span>}
          <h1 className="slideshow-title">{current.title}</h1>
          {current.description && <p className="slideshow-desc">{current.description}</p>}
          <div className="theme-hero-actions">
            {current.cta && <TypedLink link={current.cta} className="button primary" />}
            {current.secondaryCta && (
              <TypedLink link={current.secondaryCta} className="button secondary-outline" />
            )}
          </div>
        </div>
        {slides.length > 1 && (
          <div className="slideshow-controls">
            <button
              type="button"
              className="slideshow-nav-btn"
              onClick={() => setActive((prev) => (prev - 1 + slides.length) % slides.length)}
              aria-label={t('Previous')}
            >
              <ChevronLeft size={18} />
            </button>
            <div className="slideshow-dots" role="tablist">
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === active}
                  aria-label={s.title}
                  className={`slideshow-dot ${idx === active ? 'is-active' : ''}`}
                  onClick={() => setActive(idx)}
                />
              ))}
            </div>
            <button
              type="button"
              className="slideshow-nav-btn"
              onClick={() => setActive((prev) => (prev + 1) % slides.length)}
              aria-label={t('Next')}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </div>
    </section>
  )
}

type BentoItem = {
  id: string
  eyebrow?: string
  title: string
  subtitle?: string
  image: string
  imageAlt?: string
  span?: 'featured' | 'wide' | 'tall' | 'standard'
  tone?: 'light' | 'dark' | 'accent'
  link: z.infer<typeof engineLinkSchema>
}

export function BentoGridSection({ section }: { section: EngineSection }) {
  const { config, products, categories } = useStore()
  const items = (section.items as BentoItem[]) ?? []
  if (!items.length) return null

  return (
    <section className="page-width engine-content">
      {section.title || section.eyebrow || section.description ? (
        <div className="section-heading">
          <div>
            {Boolean(section.eyebrow) && <span className="eyebrow">{String(section.eyebrow)}</span>}
            {Boolean(section.title) && <h2>{String(section.title)}</h2>}
            {Boolean(section.description) && (
              <p className="section-description">{String(section.description)}</p>
            )}
          </div>
        </div>
      ) : null}
      <div className="engine-bento">
        {items.map((item) => {
          const href = config.engine
            ? resolveDestination(item.link.destination, {
                engine: config.engine,
                locale: config.locale,
                products,
                categories,
              })
            : undefined
          const body = (
            <>
              <img
                src={item.image}
                alt={item.imageAlt || item.title}
                className="bento-img"
                loading="lazy"
                width="800"
                height="600"
              />
              <div className="bento-overlay" />
              <div className="bento-copy">
                {item.eyebrow && <span className="bento-eyebrow">{item.eyebrow}</span>}
                <h3>{item.title}</h3>
                {item.subtitle && <p>{item.subtitle}</p>}
                <span className="bento-link-label">
                  {item.link.label}
                  <ArrowUpRight size={15} />
                </span>
              </div>
            </>
          )
          const cls = `bento-card bento-span--${item.span ?? 'standard'} bento-tone--${item.tone ?? 'dark'}`
          return href ? (
            <StoreLink key={item.id} href={href} className={cls}>
              {body}
            </StoreLink>
          ) : (
            <article key={item.id} className={cls}>
              {body}
            </article>
          )
        })}
      </div>
    </section>
  )
}
