import { useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, LogIn } from 'lucide-react'
import { useText } from '../core/i18n/useText'
import { useStore } from '../context/StoreContext'
import { useCustomerAuth } from '../context/CustomerAuthContext'
import { Link } from '../components/StoreRouterLink'
import { SocialAuthButtons } from '../components/SocialAuthButtons'

export default function AccountLogin() {
  const t = useText()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { config, wishlist } = useStore()
  const { login, customer } = useCustomerAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const redirectTo = params.get('redirect') || '/account'
  const resetSuccess = params.get('reset') === '1'

  if (customer) {
    return (
      <div className="page-width account-page">
        <div className="account-card">
          <span className="eyebrow">{t('SIGNED IN')}</span>
          <h1>{t('Welcome back, {name}', { name: customer.fullName })}</h1>
          <p>{customer.email}</p>
          <div className="account-actions-row">
            <Link to="/account" className="button primary">
              {t('Go to my dashboard')}
              <ArrowRight size={17} />
            </Link>
            <Link to="/account/orders" className="button secondary">
              {t('View order history')}
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (!email.trim() || !password) {
      setError(t('Please enter your email and password.'))
      return
    }
    setBusy(true)
    setError('')
    try {
      await login(email.trim(), password, wishlist)
      navigate(redirectTo)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Unable to sign in. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  const allowRegistration = config.customerAccounts?.allowRegistration !== false

  return (
    <div className="page-width account-page">
      <div className="account-card auth-card">
        <span className="eyebrow">{t('CUSTOMER ACCOUNT')}</span>
        <h1>{t('Sign in')}</h1>
        <p>{t('Access your saved wishlist, delivery details, and order history.')}</p>

        {resetSuccess && (
          <p className="inline-success" role="status">
            {t('Your password has been updated. Please sign in with your new password.')}
          </p>
        )}

        <form onSubmit={handlePasswordSubmit} noValidate className="auth-form">
          <div className="auth-field">
            <label htmlFor="login-email">{t('Email address')}</label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="auth-field">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label htmlFor="login-password">{t('Password')}</label>
              <Link to="/account/reset-password" className="text-link" style={{ fontSize: '0.85rem' }}>
                {t('Forgot password?')}
              </Link>
            </div>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && (
            <p className="inline-error" role="alert">
              {error}
            </p>
          )}

          <button className="button primary" type="submit" disabled={busy}>
            <LogIn size={17} />
            {busy ? t('Signing in…') : t('Sign in')}
          </button>
        </form>

        <SocialAuthButtons
          mode="login"
          onSuccess={() => navigate(redirectTo)}
          onError={(msg) => setError(msg)}
        />

        {allowRegistration && (
          <p className="auth-switch">
            {t('New here?')}{' '}
            <Link
              to={`/account/register${redirectTo !== '/account' ? `?redirect=${encodeURIComponent(redirectTo)}` : ''}`}
            >
              {t('Create an account')}
            </Link>
          </p>
        )}
      </div>
    </div>
  )
}
