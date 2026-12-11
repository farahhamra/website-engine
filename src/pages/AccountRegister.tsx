import { useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { UserPlus } from 'lucide-react'
import { useText } from '../core/i18n/useText'
import { useStore } from '../context/StoreContext'
import { useCustomerAuth } from '../context/CustomerAuthContext'
import { Link } from '../components/StoreRouterLink'
import { Dropdown } from '../components/Dropdown'

export default function AccountRegister() {
  const t = useText()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { config, wishlist } = useStore()
  const { register } = useCustomerAuth()

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    defaultAddress: '',
    defaultCity: '',
    defaultCountry: config.checkout.countries[0] || '',
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const redirectTo = params.get('redirect') || '/account'

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (!form.fullName.trim() || !form.email.trim() || !form.password) {
      setError(t('Please fill in all required fields.'))
      return
    }
    if (form.password.length < 6) {
      setError(t('Password must be at least 6 characters.'))
      return
    }
    if (form.password !== form.confirmPassword) {
      setError(t('Passwords do not match.'))
      return
    }
    setBusy(true)
    setError('')
    try {
      await register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim(),
        defaultAddress: form.defaultAddress.trim(),
        defaultCity: form.defaultCity.trim(),
        defaultCountry: form.defaultCountry,
        guestWishlist: wishlist,
      })
      navigate(redirectTo)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Registration failed. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page-width account-page">
      <div className="account-card auth-card">
        <span className="eyebrow">{t('CUSTOMER ACCOUNT')}</span>
        <h1>{t('Create an account')}</h1>
        <p>{t('Save your wishlist across devices and track every order in one place.')}</p>

        <form onSubmit={handleSubmit} noValidate className="auth-form">
          <div className="form-grid">
            <div className="auth-field full-width">
              <label htmlFor="reg-name">{t('Full name')}</label>
              <input
                id="reg-name"
                type="text"
                autoComplete="name"
                required
                value={form.fullName}
                onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
              />
            </div>
            <div className="auth-field">
              <label htmlFor="reg-email">{t('Email address')}</label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                required
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              />
            </div>
            <div className="auth-field">
              <label htmlFor="reg-phone">{t('Phone number')}</label>
              <input
                id="reg-phone"
                type="tel"
                autoComplete="tel"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>
            <div className="auth-field">
              <label htmlFor="reg-password">{t('Password')}</label>
              <input
                id="reg-password"
                type="password"
                autoComplete="new-password"
                required
                value={form.password}
                onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
              />
            </div>
            <div className="auth-field">
              <label htmlFor="reg-confirm">{t('Confirm password')}</label>
              <input
                id="reg-confirm"
                type="password"
                autoComplete="new-password"
                required
                value={form.confirmPassword}
                onChange={(e) => setForm((p) => ({ ...p, confirmPassword: e.target.value }))}
              />
            </div>
            <div className="auth-field full-width">
              <label htmlFor="reg-address">{t('Default street address (optional)')}</label>
              <input
                id="reg-address"
                type="text"
                autoComplete="street-address"
                value={form.defaultAddress}
                onChange={(e) => setForm((p) => ({ ...p, defaultAddress: e.target.value }))}
              />
            </div>
            <div className="auth-field">
              <label htmlFor="reg-city">{t('City')}</label>
              <input
                id="reg-city"
                type="text"
                autoComplete="address-level2"
                value={form.defaultCity}
                onChange={(e) => setForm((p) => ({ ...p, defaultCity: e.target.value }))}
              />
            </div>
            <div className="auth-field">
              <label htmlFor="reg-country">{t('Country / region')}</label>
              <Dropdown
                id="reg-country"
                name="country"
                value={form.defaultCountry}
                onValueChange={(value) => setForm((p) => ({ ...p, defaultCountry: value }))}
                placeholder={t('Select destination')}
                options={config.checkout.countries.map((c) => ({ value: c, label: c }))}
              />
            </div>
          </div>

          {error && (
            <p className="inline-error" role="alert">
              {error}
            </p>
          )}

          <button className="button primary" type="submit" disabled={busy}>
            <UserPlus size={17} />
            {busy ? t('Creating account…') : t('Create account')}
          </button>
        </form>

        <p className="auth-switch">
          {t('Already have an account?')}{' '}
          <Link to={`/account/login${redirectTo !== '/account' ? `?redirect=${encodeURIComponent(redirectTo)}` : ''}`}>
            {t('Sign in')}
          </Link>
        </p>
      </div>
    </div>
  )
}
