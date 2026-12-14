import { useEffect, useState, type FormEvent } from 'react'
import { ArrowRight, CheckCircle2, Sparkles } from 'lucide-react'
import { z } from 'zod'
import { useText } from '../core/i18n/useText'
import { useStore } from '../context/StoreContext'
import { CollectionProducts } from './CollectionSection'
import { TypedLink } from './ExtraSections'
import { SlideshowSection, BentoGridSection } from './ThemeHeroSections'
import {
  engineLinkSchema,
  type CollectionQuery,
  type EngineSection,
} from '../core/config/contracts'

function MarqueeSection({ section }: { section: EngineSection }) {
  const items = (section.items as { label: string; link?: z.infer<typeof engineLinkSchema> }[]) ?? []
  const speed = String(section.speed ?? 'normal')
  const pauseOnHover = section.pauseOnHover !== false
  if (!items.length) return null
  return (
    <section
      className={`engine-marquee engine-marquee--${speed} ${pauseOnHover ? 'is-pausable' : ''}`}
      aria-label={String(section.title || 'Highlights')}
    >
      <div className="engine-marquee-track">
        {[0, 1].map((dup) => (
          <div className="engine-marquee-group" key={dup} aria-hidden={dup === 1}>
            {items.map((item, i) => (
              <span className="engine-marquee-item" key={`${dup}-${i}`}>
                <span className="small-dot" />
                {item.link ? <TypedLink link={item.link} /> : <span>{item.label}</span>}
              </span>
            ))}
          </div>
        ))}
      </div>
    </section>
  )
}

function StatsBarSection({ section }: { section: EngineSection }) {
  const items = (section.items as { value: string; label: string; detail?: string }[]) ?? []
  if (!items.length) return null
  return (
    <section className="page-width engine-content engine-stats-section">
      {section.title || section.eyebrow ? (
        <div className="section-heading">
          <div>
            {Boolean(section.eyebrow) && <span className="eyebrow">{String(section.eyebrow)}</span>}
            {Boolean(section.title) && <h2>{String(section.title)}</h2>}
          </div>
        </div>
      ) : null}
      <div className="engine-stats-grid">
        {items.map((item, idx) => (
          <div className="engine-stat-card" key={`${item.label}-${idx}`}>
            <strong className="engine-stat-value">{item.value}</strong>
            <span className="engine-stat-label">{item.label}</span>
            {item.detail && <p className="engine-stat-detail">{item.detail}</p>}
          </div>
        ))}
      </div>
    </section>
  )
}

function FeatureCardsSection({ section }: { section: EngineSection }) {
  const variant = String(section.variant ?? 'grid')
  const items =
    (section.items as {
      id?: string
      eyebrow?: string
      title: string
      description: string
      badge?: string
      link?: z.infer<typeof engineLinkSchema>
    }[]) ?? []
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
      <div className={`engine-feature-grid engine-feature-grid--${variant}`}>
        {items.map((item, idx) => (
          <article className="engine-feature-card" key={item.id ?? idx}>
            <div className="engine-feature-top">
              {variant === 'numbered' ? (
                <span className="engine-feature-num">0{idx + 1}</span>
              ) : (
                <span className="engine-feature-icon">
                  <Sparkles size={16} />
                </span>
              )}
              {item.badge && <span className="engine-feature-badge">{item.badge}</span>}
            </div>
            {item.eyebrow && <span className="eyebrow">{item.eyebrow}</span>}
            <h3>{item.title}</h3>
            <p>{item.description}</p>
            {item.link && <TypedLink link={item.link} className="text-link" />}
          </article>
        ))}
      </div>
    </section>
  )
}

function TabbedProductsSection({ section }: { section: EngineSection }) {
  const { config } = useStore()
  const tabs =
    (section.tabs as {
      id: string
      label: string
      collectionId?: string
      query?: Partial<CollectionQuery>
    }[]) ?? []
  const [selectedId, setSelectedId] = useState(tabs[0]?.id ?? '')
  const activeTab = tabs.find((tab) => tab.id === selectedId) ?? tabs[0]
  if (!tabs.length || !activeTab) return null
  const limit = typeof section.limit === 'number' ? section.limit : 8
  const baseQuery =
    activeTab.collectionId && config.engine?.collections[activeTab.collectionId]
      ? config.engine.collections[activeTab.collectionId]
      : {}
  const query: Partial<CollectionQuery> = { ...baseQuery, ...activeTab.query, limit }

  return (
    <section className="page-width engine-content engine-tabbed-products">
      <div className="section-heading section-heading--with-tabs">
        <div>
          {Boolean(section.eyebrow) && <span className="eyebrow">{String(section.eyebrow)}</span>}
          {Boolean(section.title) && <h2>{String(section.title)}</h2>}
          {Boolean(section.description) && (
            <p className="section-description">{String(section.description)}</p>
          )}
        </div>
        <div className="engine-tab-pills" role="tablist">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={tab.id === activeTab.id}
              className={`engine-tab-pill ${tab.id === activeTab.id ? 'is-active' : ''}`}
              onClick={() => setSelectedId(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>
      <CollectionProducts query={query} />
    </section>
  )
}

function computeRemaining(endsAt: string) {
  const diff = Math.max(0, Date.parse(endsAt) - Date.now())
  if (!Number.isFinite(diff)) return { days: 0, hours: 0, mins: 0, secs: 0 }
  const totalSecs = Math.floor(diff / 1000)
  return {
    days: Math.floor(totalSecs / 86400),
    hours: Math.floor((totalSecs % 86400) / 3600),
    mins: Math.floor((totalSecs % 3600) / 60),
    secs: totalSecs % 60,
  }
}

function CountdownPromoSection({ section }: { section: EngineSection }) {
  const t = useText()
  const endsAt = String(section.endsAt ?? '')
  const [time, setTime] = useState(() => computeRemaining(endsAt))
  useEffect(() => {
    setTime(computeRemaining(endsAt))
    const timer = window.setInterval(() => setTime(computeRemaining(endsAt)), 1000)
    return () => window.clearInterval(timer)
  }, [endsAt])
  const pad = (n: number) => String(n).padStart(2, '0')
  const cta = section.cta as z.infer<typeof engineLinkSchema> | undefined

  return (
    <section className="page-width engine-content">
      <div className="engine-countdown-banner">
        <div className="engine-countdown-copy">
          {Boolean(section.badge) && <span className="slideshow-badge">{String(section.badge)}</span>}
          {Boolean(section.eyebrow) && <span className="eyebrow">{String(section.eyebrow)}</span>}
          {Boolean(section.title) && <h2>{String(section.title)}</h2>}
          {Boolean(section.description) && <p>{String(section.description)}</p>}
          <div className="engine-countdown-clocks" aria-label={t('Offer countdown')}>
            {[
              ['d', pad(time.days)],
              ['h', pad(time.hours)],
              ['m', pad(time.mins)],
              ['s', pad(time.secs)],
            ].map(([unit, val]) => (
              <div className="engine-countdown-unit" key={unit}>
                <strong>{val}</strong>
                <span>{unit}</span>
              </div>
            ))}
          </div>
          {cta && <TypedLink link={cta} className="button primary" />}
        </div>
        {Boolean(section.image) && (
          <div className="engine-countdown-media">
            <img
              src={String(section.image)}
              alt={String(section.imageAlt ?? section.title ?? '')}
              loading="lazy"
              width="520"
              height="380"
            />
          </div>
        )}
      </div>
    </section>
  )
}

function NewsletterCtaSection({ section }: { section: EngineSection }) {
  const t = useText()
  const [email, setEmail] = useState('')
  const [subscribed, setSubscribed] = useState(false)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !email.includes('@')) return
    setSubscribed(true)
    setEmail('')
  }

  return (
    <section className="page-width engine-content">
      <div className="engine-newsletter-box">
        <div className="engine-newsletter-copy">
          {Boolean(section.eyebrow) && <span className="eyebrow">{String(section.eyebrow)}</span>}
          {Boolean(section.title) && <h2>{String(section.title)}</h2>}
          {Boolean(section.description) && <p>{String(section.description)}</p>}
        </div>
        <div className="engine-newsletter-form-wrap">
          {subscribed ? (
            <p className="engine-newsletter-done" role="status">
              <CheckCircle2 size={18} />
              <span>{t('Thank you — you are on the list.')}</span>
            </p>
          ) : (
            <form className="engine-newsletter-form" onSubmit={handleSubmit}>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={String(section.placeholder ?? 'you@example.com')}
                aria-label={t('Email')}
              />
              <button type="submit" className="button primary">
                {String(section.buttonLabel ?? t('Subscribe'))}
                <ArrowRight size={16} />
              </button>
            </form>
          )}
          {Boolean(section.disclaimer) && (
            <p className="engine-newsletter-disclaimer">{String(section.disclaimer)}</p>
          )}
        </div>
      </div>
    </section>
  )
}

export default function ThemeSections({ section }: { section: EngineSection }) {
  switch (section.type) {
    case 'slideshow':
      return <SlideshowSection section={section} />
    case 'bento-grid':
      return <BentoGridSection section={section} />
    case 'marquee':
      return <MarqueeSection section={section} />
    case 'stats-bar':
      return <StatsBarSection section={section} />
    case 'feature-cards':
      return <FeatureCardsSection section={section} />
    case 'tabbed-products':
      return <TabbedProductsSection section={section} />
    case 'countdown-promo':
      return <CountdownPromoSection section={section} />
    case 'newsletter-cta':
      return <NewsletterCtaSection section={section} />
    default:
      return null
  }
}
