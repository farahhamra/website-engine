import { useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, KeyRound, LogIn, Mail } from 'lucide-react'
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
  const { login, requestOtp, verifyOtp, customer } = useCustomerAuth()

  const allowOtpLogin = config.customerAccounts?.allowOtpLogin !== false
  const [mode, setMode] = useState<'password' | 'otp'>('password')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [otpCode, setOtpCode] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [infoMsg, setInfoMsg] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const redirectTo = params.get('redirect') || '/account'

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

  const handleSendOtp = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (!email.trim()) {
      setError(t('Please enter your email address.'))
      return
    }
    setBusy(true)
    setError('')
    setInfoMsg('')
    try {
      const res = await requestOtp({ email: email.trim(), purpose: 'login' })
      setOtpSent(true)
      setInfoMsg(res.devCode ? `${res.message} (${res.devCode})` : res.message)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Could not send verification code.'))
    } finally {
      setBusy(false)
    }
  }

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (!/^\d{6}$/.test(otpCode.trim())) {
      setError(t('Enter the 6-digit verification code sent to your email.'))
      return
    }
    setBusy(true)
    setError('')
    try {
      await verifyOtp({
        email: email.trim(),
        code: otpCode.trim(),
        purpose: 'login',
        guestWishlist: wishlist,
      })
      navigate(redirectTo)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Invalid or expired verification code.'))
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

        {allowOtpLogin && (
          <div className="auth-mode-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'password'}
              className={mode === 'password' ? 'active' : ''}
              onClick={() => {
                setMode('password')
                setError('')
                setInfoMsg('')
              }}
            >
              <KeyRound size={15} />
              {t('Password')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'otp'}
              className={mode === 'otp' ? 'active' : ''}
              onClick={() => {
                setMode('otp')
                setError('')
              }}
            >
              <Mail size={15} />
              {t('Email OTP')}
            </button>
          </div>
        )}

        {mode === 'password' ? (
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
              <label htmlFor="login-password">{t('Password')}</label>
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
        ) : (
          <form
            onSubmit={otpSent ? handleVerifyOtp : handleSendOtp}
            noValidate
            className="auth-form"
          >
            <div className="auth-field">
              <label htmlFor="otp-login-email">{t('Email address')}</label>
              <input
                id="otp-login-email"
                type="email"
                autoComplete="email"
                required
                disabled={otpSent}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            {otpSent && (
              <div className="auth-field">
                <label htmlFor="otp-login-code">{t('6-digit verification code')}</label>
                <input
                  id="otp-login-code"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="000000"
                  className="otp-code-input"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                />
              </div>
            )}

            {infoMsg && <p className="inline-success">{infoMsg}</p>}
            {error && (
              <p className="inline-error" role="alert">
                {error}
              </p>
            )}

            <button className="button primary" type="submit" disabled={busy}>
              <Mail size={17} />
              {busy
                ? t('Please wait…')
                : otpSent
                  ? t('Verify & sign in')
                  : t('Send verification code')}
            </button>

            {otpSent && (
              <button
                type="button"
                className="text-link"
                onClick={() => {
                  setOtpSent(false)
                  setOtpCode('')
                  setInfoMsg('')
                }}
              >
                {t('Use a different email')}
              </button>
            )}
          </form>
        )}

        <SocialAuthButtons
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
