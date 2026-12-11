import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Heart, LogOut, Package, Save, User } from 'lucide-react'
import { useText } from '../core/i18n/useText'
import { useStore } from '../context/StoreContext'
import { useCustomerAuth } from '../context/CustomerAuthContext'
import { Link } from '../components/StoreRouterLink'
import { Dropdown } from '../components/Dropdown'
import { Money } from '../components/Shared'
import type { CustomerOrder } from '../core/schema'

export default function AccountDashboard() {
  const t = useText()
  const navigate = useNavigate()
  const { config, provider, wishlistCount } = useStore()
  const { customer, sessionToken, loading, logout, updateProfile } = useCustomerAuth()

  const [orders, setOrders] = useState<CustomerOrder[]>([])
  const [profile, setProfile] = useState({
    fullName: '',
    phone: '',
    defaultAddress: '',
    defaultCity: '',
    defaultCountry: '',
    postalCode: '',
  })
  const [saving, setSaving] = useState(false)
  const [savedMsg, setSavedMsg] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!loading && !customer) {
      navigate('/account/login?redirect=/account', { replace: true })
    }
  }, [loading, customer, navigate])

  useEffect(() => {
    if (customer) {
      setProfile({
        fullName: customer.fullName || '',
        phone: customer.phone || '',
        defaultAddress: customer.defaultAddress || '',
        defaultCity: customer.defaultCity || '',
        defaultCountry: customer.defaultCountry || config.checkout.countries[0] || '',
        postalCode: customer.postalCode || '',
      })
    }
  }, [customer, config.checkout.countries])

  useEffect(() => {
    if (!sessionToken || !provider.listCustomerOrders) return
    const ctrl = new AbortController()
    provider
      .listCustomerOrders(sessionToken, ctrl.signal)
      .then((res) => setOrders(res.orders || []))
      .catch(() => {})
    return () => ctrl.abort()
  }, [sessionToken, provider])

  if (loading || !customer) {
    return (
      <div className="startup-state" role="status">
        {t('Loading…')}
      </div>
    )
  }

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSavedMsg('')
    try {
      await updateProfile(profile)
      setSavedMsg(t('Profile saved successfully.'))
      setTimeout(() => setSavedMsg(''), 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to save profile.'))
    } finally {
      setSaving(false)
    }
  }

  const handleSignOut = async () => {
    await logout()
    navigate('/')
  }

  return (
    <div className="page-width account-page">
      <div className="account-header">
        <div>
          <span className="eyebrow">{t('CUSTOMER DASHBOARD')}</span>
          <h1>{t('Hello, {name}', { name: customer.fullName })}</h1>
          <p>{customer.email}</p>
        </div>
        <button type="button" className="button secondary" onClick={handleSignOut}>
          <LogOut size={16} />
          {t('Sign out')}
        </button>
      </div>

      <div className="account-stats-grid">
        <Link to="/account/orders" className="account-stat-card">
          <Package size={22} />
          <div>
            <strong>{orders.length}</strong>
            <span>{t('Orders placed')}</span>
          </div>
        </Link>
        <Link to="/wishlist" className="account-stat-card">
          <Heart size={22} />
          <div>
            <strong>{wishlistCount}</strong>
            <span>{t('Saved in wishlist')}</span>
          </div>
        </Link>
        <div className="account-stat-card">
          <User size={22} />
          <div>
            <strong>{customer.defaultCity || customer.defaultCountry || t('Not set')}</strong>
            <span>{t('Default destination')}</span>
          </div>
        </div>
      </div>

      <div className="account-dashboard-grid">
        <section className="account-card">
          <h2>{t('Profile & delivery address')}</h2>
          <form onSubmit={handleSaveProfile} className="auth-form">
            <div className="form-grid">
              <div className="auth-field">
                <label htmlFor="prof-name">{t('Full name')}</label>
                <input
                  id="prof-name"
                  type="text"
                  value={profile.fullName}
                  onChange={(e) => setProfile((p) => ({ ...p, fullName: e.target.value }))}
                />
              </div>
              <div className="auth-field">
                <label htmlFor="prof-phone">{t('Phone number')}</label>
                <input
                  id="prof-phone"
                  type="tel"
                  value={profile.phone}
                  onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                />
              </div>
              <div className="auth-field full-width">
                <label htmlFor="prof-address">{t('Street address')}</label>
                <input
                  id="prof-address"
                  type="text"
                  value={profile.defaultAddress}
                  onChange={(e) => setProfile((p) => ({ ...p, defaultAddress: e.target.value }))}
                />
              </div>
              <div className="auth-field">
                <label htmlFor="prof-city">{t('City')}</label>
                <input
                  id="prof-city"
                  type="text"
                  value={profile.defaultCity}
                  onChange={(e) => setProfile((p) => ({ ...p, defaultCity: e.target.value }))}
                />
              </div>
              <div className="auth-field">
                <label htmlFor="prof-country">{t('Country / region')}</label>
                <Dropdown
                  id="prof-country"
                  name="country"
                  value={profile.defaultCountry}
                  onValueChange={(value) => setProfile((p) => ({ ...p, defaultCountry: value }))}
                  placeholder={t('Select destination')}
                  options={config.checkout.countries.map((c) => ({ value: c, label: c }))}
                />
              </div>
            </div>

            {error && <p className="inline-error">{error}</p>}
            {savedMsg && <p className="inline-success">{savedMsg}</p>}

            <button className="button primary" type="submit" disabled={saving}>
              <Save size={16} />
              {saving ? t('Saving…') : t('Save profile')}
            </button>
          </form>
        </section>

        <section className="account-card">
          <div className="account-card-head">
            <h2>{t('Recent orders')}</h2>
            <Link to="/account/orders" className="text-link">
              {t('View all')}
            </Link>
          </div>
          {orders.length === 0 ? (
            <p className="muted-copy">{t('You have not placed any orders yet.')}</p>
          ) : (
            <div className="recent-orders-list">
              {orders.slice(0, 4).map((order) => (
                <Link
                  key={order.orderNumber}
                  to={`/account/orders?order=${encodeURIComponent(order.orderNumber)}`}
                  className="recent-order-row"
                >
                  <div>
                    <strong>{order.orderNumber}</strong>
                    <span>{new Date(order.createdAt).toLocaleDateString()}</span>
                  </div>
                  <div className="recent-order-meta">
                    <span className={`order-status-pill status-${order.status}`}>{order.status}</span>
                    <strong>
                      <Money amount={order.total} />
                    </strong>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
