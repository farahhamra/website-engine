import { ArrowRight, ArrowUpRight, ShieldCheck, Truck, Headphones, Sparkles } from 'lucide-react'
import { useText } from '../core/i18n/useText'
import { Link } from '../components/StoreRouterLink'
import { useStore } from '../context/StoreContext'
import { ProductCard, StoreLink } from '../components/Shared'
import { CategoryVisual } from '../components/CategoryVisual'
import { CollectionLink, useSectionCategories, useSectionProducts } from '../templates/shared'
import type {
  BannerSection,
  CategoriesSection,
  HeaderProps,
  HeroSection,
  ProductsSection,
  StorefrontTemplate,
} from '../templates/types'
import { FlexibleFooter, FlexibleHeader, type FooterVariant, type HeaderVariant } from './FlexibleChrome'

export type UniversalThemePreset = {
  id: string
  headerVariant: HeaderVariant
  footerVariant: FooterVariant
  cardVariant: 'minimal' | 'bordered' | 'elevated' | 'tech-spec'
}

export function createUniversalTheme(preset: UniversalThemePreset): StorefrontTemplate {
  function Header(props: HeaderProps) {
    return <FlexibleHeader {...props} defaultVariant={preset.headerVariant} />
  }

  function Hero({ section }: { section: HeroSection }) {
    const t = useText()
    const { config } = useStore()
    return (
      <section className={`theme-hero theme-hero--${preset.id} page-width`}>
        <div className="theme-hero-copy">
          {section.eyebrow && (
            <span className="eyebrow">
              <span className="small-dot" />
              {section.eyebrow}
            </span>
          )}
          <h1>{section.title}</h1>
          {section.description && <p className="theme-hero-desc">{section.description}</p>}
          <div className="theme-hero-actions">
            <StoreLink className="button primary" href={section.cta.href}>
              {section.cta.label}
              <ArrowUpRight size={18} />
            </StoreLink>
            {section.secondaryCta && (
              <StoreLink className="button secondary-outline" href={section.secondaryCta.href}>
                {section.secondaryCta.label}
                <ArrowUpRight size={17} />
              </StoreLink>
            )}
          </div>
          {section.footnote && (
            <div className="theme-hero-footnote">
              <span className="line" />
              <span>{section.footnote}</span>
            </div>
          )}
        </div>
        <div className="theme-hero-media">
          <div className="theme-hero-frame">
            <img
              src={section.image}
              alt={section.imageAlt}
              width="720"
              height="580"
              fetchPriority="high"
            />
            {(section.imageLabel || section.edition) && (
              <div className="theme-hero-badge-card">
                {section.imageLabel && (
                  <span className="theme-hero-badge-label">
                    <span className="small-dot" />
                    {section.imageLabel}
                  </span>
                )}
                {section.edition && (
                  <strong className="theme-hero-badge-edition">
                    {config.brand.name} · {section.edition}
                  </strong>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    )
  }

  function Products({ section }: { section: ProductsSection }) {
    const products = useSectionProducts(section)
    const { config } = useStore()
    if (!products.length) return null
    const mergedCard = {
      variant:
        config.presentation.productCard.variant && config.presentation.productCard.variant !== 'theme'
          ? config.presentation.productCard.variant
          : preset.cardVariant,
      ...section.card,
    }
    return (
      <section className="section page-width theme-products">
        <div className="section-heading">
          <div>
            {section.eyebrow && <span className="eyebrow">{section.eyebrow}</span>}
            <h2>{section.title}</h2>
            {section.description && <p className="section-description">{section.description}</p>}
          </div>
          <CollectionLink section={section} />
        </div>
        <div className="product-grid">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} options={mergedCard} />
          ))}
        </div>
      </section>
    )
  }

  function Categories({ section }: { section: CategoriesSection }) {
    const categories = useSectionCategories(section)
    if (!categories.length) return null
    return (
      <section className="section page-width theme-categories">
        <div className="section-heading">
          <div>
            {section.eyebrow && <span className="eyebrow">{section.eyebrow}</span>}
            <h2>{section.title}</h2>
            {section.description && <p className="section-description">{section.description}</p>}
          </div>
        </div>
        <div className="theme-category-grid">
          {categories.map((category, index) => (
            <Link
              to={`/catalog?category=${category.id}`}
              className="theme-category-card"
              key={category.id}
            >
              <div className="theme-category-media">
                <CategoryVisual name={category.name} image={category.image} index={index} />
              </div>
              <div className="theme-category-body">
                <span className="theme-category-index">0{index + 1}</span>
                <h3>{category.name}</h3>
                {category.description && <p>{category.description}</p>}
              </div>
              <span className="theme-category-arrow" aria-hidden="true">
                <ArrowUpRight size={18} />
              </span>
            </Link>
          ))}
        </div>
      </section>
    )
  }

  function Banner({ section }: { section: BannerSection }) {
    return (
      <section className="page-width theme-banner-wrap">
        <div className="theme-banner">
          <div className="theme-banner-copy">
            {section.eyebrow && <span className="eyebrow">{section.eyebrow}</span>}
            <h2>{section.title}</h2>
            {section.description && <p>{section.description}</p>}
            <div className="theme-hero-actions">
              <StoreLink className="button primary" href={section.cta.href}>
                {section.cta.label}
                <ArrowRight size={17} />
              </StoreLink>
              {section.secondaryCta && (
                <StoreLink className="button secondary-outline" href={section.secondaryCta.href}>
                  {section.secondaryCta.label}
                </StoreLink>
              )}
            </div>
          </div>
          {section.image && (
            <div className="theme-banner-media">
              <img src={section.image} alt={section.imageAlt} loading="lazy" width="600" height="440" />
            </div>
          )}
        </div>
      </section>
    )
  }

  function Benefits() {
    const t = useText()
    const { config } = useStore()
    const icons = [ShieldCheck, Truck, Headphones, Sparkles]
    if (!config.benefits.length) return null
    return (
      <section className="page-width theme-benefits" aria-label={t('Shopping with us')}>
        <div className="theme-benefits-grid">
          {config.benefits.map((benefit, index) => {
            const Icon = icons[index % icons.length]
            return (
              <div className="theme-benefit-card" key={benefit.title}>
                <div className="theme-benefit-icon">
                  <Icon size={20} strokeWidth={1.6} />
                </div>
                <div>
                  <h3>{benefit.title}</h3>
                  <p>{benefit.description}</p>
                </div>
              </div>
            )
          })}
        </div>
      </section>
    )
  }

  function Footer() {
    return <FlexibleFooter defaultVariant={preset.footerVariant} />
  }

  return {
    Header,
    Footer,
    Hero,
    Products,
    Categories,
    Banner,
    Benefits,
  }
}
