import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { KeyRound, Mail, ShieldCheck } from 'lucide-react'
import { useText } from '../core/i18n/useText'
import { useCustomerAuth } from '../context/CustomerAuthContext'
import { Link } from '../components/StoreRouterLink'

export default function AccountResetPassword() {
  const t = useText()
  const navigate = useNavigate()
  const { requestOtp, resetPassword } = useCustomerAuth()

  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [step, setStep] = useState<'request' | 'confirm'>('request')
  const [infoMsg, setInfoMsg] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const handleRequestCode = async (e: FormEvent) => {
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
      const res = await requestOtp({ email: email.trim(), purpose: 'reset_password' })
      setStep('confirm')
      setInfoMsg(res.devCode ? `${res.message} (${res.devCode})` : res.message)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Could not send reset code.'))
    } finally {
      setBusy(false)
    }
  }

  const handleConfirmReset = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (!/^\d{6}$/.test(code.trim())) {
      setError(t('Enter the 6-digit verification code sent to your email.'))
      return
    }
    if (newPassword.length < 6) {
      setError(t('Password must be at least 6 characters.'))
      return
    }
    if (newPassword !== confirmPassword) {
      setError(t('Passwords do not match.'))
      return
    }
    setBusy(true)
    setError('')
    try {
      await resetPassword({
        email: email.trim(),
        code: code.trim(),
        newPassword,
      })
      navigate('/account/login?reset=1')
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Could not reset password. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page-width account-page">
      <div className="account-card auth-card">
        <span className="eyebrow">{t('PASSWORD RESET')}</span>
        <h1>{step === 'request' ? t('Reset your password') : t('Enter verification code')}</h1>
        <p>
          {step === 'request'
            ? t('Enter your account email and we will send a 6-digit verification code.')
            : t('Enter the 6-digit code sent to {email} and choose a new password.', { email })}
        </p>

        {step === 'request' ? (
          <form onSubmit={handleRequestCode} noValidate className="auth-form">
            <div className="auth-field">
              <label htmlFor="reset-email">{t('Email address')}</label>
              <input
                id="reset-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            {error && (
              <p className="inline-error" role="alert">
                {error}
              </p>
            )}

            <button className="button primary" type="submit" disabled={busy}>
              <Mail size={17} />
              {busy ? t('Sending code…') : t('Send reset code')}
            </button>
          </form>
        ) : (
          <form onSubmit={handleConfirmReset} noValidate className="auth-form">
            <div className="auth-field">
              <label htmlFor="reset-code">{t('6-digit verification code')}</label>
              <input
                id="reset-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="000000"
                className="otp-code-input"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              />
            </div>
            <div className="auth-field">
              <label htmlFor="reset-password">{t('New password')}</label>
              <input
                id="reset-password"
                type="password"
                autoComplete="new-password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <div className="auth-field">
              <label htmlFor="reset-confirm">{t('Confirm new password')}</label>
              <input
                id="reset-confirm"
                type="password"
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>

            {infoMsg && <p className="inline-success">{infoMsg}</p>}
            {error && (
              <p className="inline-error" role="alert">
                {error}
              </p>
            )}

            <button className="button primary" type="submit" disabled={busy}>
              <ShieldCheck size={17} />
              {busy ? t('Updating password…') : t('Reset password')}
            </button>

            <button
              type="button"
              className="text-link"
              onClick={() => {
                setStep('request')
                setCode('')
                setError('')
              }}
            >
              <KeyRound size={14} style={{ display: 'inline', marginInlineEnd: 6 }} />
              {t('Use a different email')}
            </button>
          </form>
        )}

        <p className="auth-switch">
          {t('Remembered your password?')} <Link to="/account/login">{t('Sign in')}</Link>
        </p>
      </div>
    </div>
  )
}
