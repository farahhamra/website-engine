import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Package, RotateCcw } from 'lucide-react'
import { useText } from '../core/i18n/useText'
import { useStore } from '../context/StoreContext'
import { useCustomerAuth } from '../context/CustomerAuthContext'
import { Link } from '../components/StoreRouterLink'
import { EmptyState, Money } from '../components/Shared'
import type { CustomerOrder } from '../core/schema'

export default function AccountOrders() {
  const t = useText()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { provider, addToCart } = useStore()
  const { customer, sessionToken, loading } = useCustomerAuth()

  const [orders, setOrders] = useState<CustomerOrder[]>([])
  const [fetching, setFetching] = useState(true)
  const [expanded, setExpanded] = useState<string | null>(() => params.get('order'))

  useEffect(() => {
    if (!loading && !customer) {
      navigate('/account/login?redirect=/account/orders', { replace: true })
    }
  }, [loading, customer, navigate])

  useEffect(() => {
    if (!sessionToken || !provider.listCustomerOrders) return
    const ctrl = new AbortController()
    setFetching(true)
    provider
      .listCustomerOrders(sessionToken, ctrl.signal)
      .then((res) => {
        const list = res.orders || []
        setOrders(list)
        if (!expanded && list[0]) setExpanded(list[0].orderNumber)
      })
      .catch(() => {})
      .finally(() => setFetching(false))
    return () => ctrl.abort()
  }, [sessionToken, provider])

  if (loading || fetching) {
    return (
      <div className="startup-state" role="status">
        {t('Loading orders…')}
      </div>
    )
  }

  const handleReorder = (order: CustomerOrder) => {
    for (const item of order.items) {
      addToCart(item.productId, item.variantId, item.quantity)
    }
    navigate('/cart')
  }

  return (
    <div className="page-width account-page">
      <Link to="/account" className="back-link">
        <ArrowLeft size={16} />
        {t('Back to dashboard')}
      </Link>

      <div className="page-intro">
        <span className="eyebrow">{t('ORDER HISTORY')}</span>
        <h1>{t('Your orders')}</h1>
        <p>{t('Track order statuses, payment details, and reorder past purchases.')}</p>
      </div>

      {orders.length === 0 ? (
        <EmptyState
          title={t('No orders yet.')}
          text={t('When you place an order, it will appear here with live status updates.')}
        />
      ) : (
        <div className="orders-stack">
          {orders.map((order) => {
            const isOpen = expanded === order.orderNumber
            return (
              <article key={order.orderNumber} className="order-history-card">
                <button
                  type="button"
                  className="order-history-summary"
                  aria-expanded={isOpen}
                  onClick={() => setExpanded(isOpen ? null : order.orderNumber)}
                >
                  <div className="order-history-id">
                    <Package size={18} />
                    <div>
                      <strong>{order.orderNumber}</strong>
                      <span>
                        {new Date(order.createdAt).toLocaleDateString()} · {order.items.length}{' '}
                        {t('items')}
                      </span>
                    </div>
                  </div>
                  <div className="order-history-badges">
                    <span className={`order-status-pill status-${order.status}`}>{order.status}</span>
                    <span className="order-payment-pill">{order.paymentMethodLabel}</span>
                    <strong>
                      <Money amount={order.total} />
                    </strong>
                  </div>
                </button>

                {isOpen && (
                  <div className="order-history-details">
                    <div className="order-meta-strip">
                      <span>
                        {t('Shipping')}: <strong>{order.shippingMethodLabel}</strong>
                      </span>
                      <span>
                        {t('Payment status')}: <strong>{order.paymentStatus}</strong>
                      </span>
                    </div>
                    <div className="order-items-list">
                      {order.items.map((item, idx) => (
                        <div key={`${item.variantId}-${idx}`} className="order-item-row">
                          {item.image && (
                            <img src={item.image} alt={item.name} width="56" height="56" />
                          )}
                          <div className="order-item-copy">
                            <strong>{item.name}</strong>
                            <span>
                              {item.variantLabel || item.sku} × {item.quantity}
                            </span>
                          </div>
                          <strong>
                            <Money amount={item.lineTotal} />
                          </strong>
                        </div>
                      ))}
                    </div>
                    <div className="order-history-footer">
                      <div className="order-totals-inline">
                        <span>
                          {t('Subtotal')}: <Money amount={order.subtotal} />
                        </span>
                        <span>
                          {t('Delivery')}:{' '}
                          {order.shipping === 0 ? (
                            t('Complimentary')
                          ) : (
                            <Money amount={order.shipping} />
                          )}
                        </span>
                        <strong>
                          {t('Total')}: <Money amount={order.total} />
                        </strong>
                      </div>
                      <button
                        type="button"
                        className="button secondary"
                        onClick={() => handleReorder(order)}
                      >
                        <RotateCcw size={15} />
                        {t('Reorder items')}
                      </button>
                    </div>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
