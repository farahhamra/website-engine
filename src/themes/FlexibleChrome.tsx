import { Search, ShieldCheck, Truck, Headphones, Sparkles } from 'lucide-react'
import { useText } from '../core/i18n/useText'
import { useStore } from '../context/StoreContext'
import {
  Brand,
  Navigation,
  HeaderActions,
  FooterDirectory,
  FooterCta,
  FooterLegal,
  FooterLinks,
} from '../templates/shared'
import type { HeaderProps } from '../templates/types'

export type HeaderVariant = 'minimal' | 'centered' | 'utility-bar' | 'mega-search'
export type FooterVariant = 'multi-column' | 'editorial-split' | 'minimal'

export function FlexibleHeader({
  defaultVariant = 'mega-search',
  ...props
}: HeaderProps & { defaultVariant?: HeaderVariant }) {
  const t = useText()
  const { config } = useStore()
  const hdr = config.presentation.header
  const variant: HeaderVariant =
    hdr.variant && hdr.variant !== 'theme' ? (hdr.variant as HeaderVariant) : defaultVariant
  const showUtility = hdr.showUtilityBar ?? (variant === 'utility-bar' || variant === 'mega-search')
  const primaryContact = config.engine?.business?.contacts?.[0]

  return (
    <header className={`site-header theme-header theme-header--${variant}`} data-header-variant={variant}>
      {showUtility && hdr.showAnnouncement && (
        <div className="theme-utility-bar">
          <div className="page-width theme-utility-inner">
            <span className="theme-utility-msg">{config.announcement || config.brand.tagline}</span>
            <div className="theme-utility-meta">
              {primaryContact?.value && <span>{primaryContact.value}</span>}
              <span className="theme-utility-locale">
                {config.currency} / {config.locale.split('-')[0].toUpperCase()}
              </span>
            </div>
          </div>
        </div>
      )}

      {variant === 'centered' ? (
        <>
          <div className="page-width theme-header-centered-row">
            <div className="theme-header-left-slot">
              <Navigation />
            </div>
            <Brand symbol />
            <HeaderActions {...props} />
          </div>
          {props.menuOpen && <Navigation mobile />}
        </>
      ) : variant === 'minimal' ? (
        <>
          <div className="page-width theme-header-main-row">
            <Brand symbol />
            <Navigation />
            <HeaderActions {...props} />
          </div>
          {props.menuOpen && <Navigation mobile />}
        </>
      ) : (
        <>
          <div className="page-width theme-header-main-row theme-header-main-row--spacious">
            <Brand symbol />
            {hdr.showSearch && (
              <button
                type="button"
                className="theme-mega-search-trigger"
                onClick={props.onSearch}
                aria-label={t('Open search')}
              >
                <Search size={18} />
                <span className="theme-mega-search-placeholder">{hdr.searchLabel}</span>
                <span className="theme-mega-search-kbd">{t('Explore')}</span>
              </button>
            )}
            <HeaderActions {...props} showSearch={!hdr.showSearch} />
          </div>
          <div className="theme-header-nav-strip">
            <div className="page-width theme-header-nav-strip-inner">
              <Navigation />
              {hdr.showTagline && config.brand.tagline && (
                <span className="theme-header-tagline">
                  <span className="small-dot" />
                  {config.brand.tagline}
                </span>
              )}
            </div>
          </div>
          {props.menuOpen && <Navigation mobile />}
        </>
      )}
    </header>
  )
}

export function FlexibleFooter({
  defaultVariant = 'multi-column',
}: {
  defaultVariant?: FooterVariant
}) {
  const t = useText()
  const { config } = useStore()
  const ftr = config.presentation.footer
  const variant: FooterVariant =
    ftr.variant && ftr.variant !== 'theme' ? (ftr.variant as FooterVariant) : defaultVariant
  const showTrustBar = ftr.showTrustBar ?? config.benefits.length > 0
  const trustIcons = [ShieldCheck, Truck, Headphones, Sparkles]

  return (
    <footer
      className={`site-footer theme-footer theme-footer--${variant}`}
      data-footer-variant={variant}
      data-custom-columns={config.footer.columns.length > 0}
      data-show-categories={ftr.showCategories}
    >
      {showTrustBar && config.benefits.length > 0 && variant !== 'minimal' && (
        <div className="theme-footer-trust">
          <div className="page-width theme-footer-trust-grid">
            {config.benefits.map((b, i) => {
              const Icon = trustIcons[i % trustIcons.length]
              return (
                <div className="theme-footer-trust-item" key={b.title}>
                  <Icon size={18} strokeWidth={1.6} />
                  <div>
                    <strong>{b.title}</strong>
                    <span>{b.description}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div className="page-width">
        {variant === 'minimal' ? (
          <div className="theme-footer-minimal-row">
            <div className="theme-footer-minimal-brand">
              <Brand symbol />
              {ftr.showDescription && <p>{config.brand.tagline}</p>}
            </div>
            <FooterLinks />
          </div>
        ) : variant === 'editorial-split' ? (
          <div className="theme-footer-editorial-grid">
            <div className="theme-footer-editorial-lead">
              <Brand symbol />
              <h2>{config.brand.tagline}</h2>
              {ftr.showDescription && <p>{config.brand.description}</p>}
              <FooterCta label={t('Find your next upgrade')} href="/catalog" className="button primary" />
            </div>
            <div className="theme-footer-directory-cols">
              <FooterDirectory categoriesTitle="CATEGORIES" linksTitle="EXPLORE" />
            </div>
          </div>
        ) : (
          <div className="theme-footer-multi-grid">
            <div className="theme-footer-brand-col">
              <Brand symbol />
              <h3>{config.brand.tagline}</h3>
              {ftr.showDescription && <p>{config.brand.description}</p>}
              <FooterCta label={t('Browse catalog')} href="/catalog" />
            </div>
            <FooterDirectory categoriesTitle="CATEGORIES" linksTitle="COMPANY & HELP" />
          </div>
        )}

        {config.footer.text && variant !== 'minimal' && (
          <div className="theme-footer-statement">
            <span className="small-dot" />
            <span>{config.footer.text}</span>
          </div>
        )}
        <FooterLegal />
      </div>
    </footer>
  )
}
