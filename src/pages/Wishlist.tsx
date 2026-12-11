import { Heart, ShoppingBag, Trash2 } from 'lucide-react'
import { useText } from '../core/i18n/useText'
import { useStore } from '../context/StoreContext'
import { Link } from '../components/StoreRouterLink'
import { EmptyState, Money } from '../components/Shared'

export default function Wishlist() {
  const t = useText()
  const { wishlist, products, toggleWishlist, addToCart } = useStore()

  const savedProducts = wishlist
    .map((entry) => ({
      entry,
      product: products.find((p) => p.id === entry.productId),
    }))
    .filter((item): item is { entry: (typeof wishlist)[number]; product: NonNullable<typeof item.product> } =>
      Boolean(item.product),
    )

  if (savedProducts.length === 0) {
    return (
      <EmptyState
        title={t('Your wishlist is empty.')}
        text={t('Tap the heart icon on any product to save favorites for later.')}
      />
    )
  }

  return (
    <div className="page-width account-page">
      <div className="page-intro">
        <span className="eyebrow">{t('SAVED FAVORITES')}</span>
        <h1>
          {t('Wishlist')}
          <span className="heading-count">{savedProducts.length}</span>
        </h1>
      </div>

      <div className="wishlist-grid">
        {savedProducts.map(({ entry, product }) => {
          const preferred =
            product.variants.find((v) => v.id === entry.variantId && v.stock > 0) ||
            product.variants.find((v) => v.stock > 0) ||
            product.variants[0]
          const price = preferred?.price ?? Math.min(...product.variants.map((v) => v.price))
          const inStock = Boolean(preferred && preferred.stock > 0)

          return (
            <article key={product.id} className="wishlist-card">
              <Link to={`/products/${product.slug}`} className="wishlist-card-media">
                <img src={product.images[0]} alt={product.name} width="400" height="360" loading="lazy" />
              </Link>
              <div className="wishlist-card-body">
                <span className="eyebrow">{product.brand}</span>
                <Link to={`/products/${product.slug}`} className="product-name">
                  {product.name}
                </Link>
                <strong className="product-price">
                  <Money amount={price} />
                </strong>
                <div className="wishlist-card-actions">
                  <button
                    type="button"
                    className="button primary"
                    disabled={!inStock}
                    onClick={() => preferred && addToCart(product.id, preferred.id, 1, product)}
                  >
                    <ShoppingBag size={15} />
                    {inStock ? t('Add to bag') : t('Sold out')}
                  </button>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={t('Remove from wishlist')}
                    onClick={() => void toggleWishlist(product.id)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              <span className="wishlist-badge-icon" aria-hidden="true">
                <Heart size={14} fill="currentColor" />
              </span>
            </article>
          )
        })}
      </div>
    </div>
  )
}
