import { useEffect, useRef, useState } from 'react'
import { useText } from '../core/i18n/useText'
import { useStore } from '../context/StoreContext'
import { useCustomerAuth } from '../context/CustomerAuthContext'

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (opts: {
            client_id: string
            callback: (resp: { credential?: string }) => void
          }) => void
          renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void
          prompt: () => void
        }
      }
    }
    AppleID?: {
      auth?: {
        init: (opts: Record<string, unknown>) => void
        signIn: () => Promise<{
          authorization?: { id_token?: string }
          user?: { name?: { firstName?: string; lastName?: string } }
        }>
      }
    }
  }
}

function loadExternalScript(src: string, id: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.getElementById(id)) {
      resolve()
      return
    }
    const script = document.createElement('script')
    script.id = id
    script.src = src
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error(`Failed to load ${src}`))
    document.head.appendChild(script)
  })
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  )
}

function AppleIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
    </svg>
  )
}

export function SocialAuthButtons({
  mode = 'login',
  onSuccess,
  onError,
}: {
  mode?: 'login' | 'register'
  onSuccess: () => void
  onError: (message: string) => void
}) {
  const t = useText()
  const { config, wishlist } = useStore()
  const { oauthLogin } = useCustomerAuth()
  const googleBtnRef = useRef<HTMLDivElement>(null)
  const [gsiReady, setGsiReady] = useState(false)
  const [appleBusy, setAppleBusy] = useState(false)

  const oauth = config.customerAccounts?.oauth
  const showGoogle = Boolean(oauth?.googleEnabled)
  const showApple = Boolean(oauth?.appleEnabled)
  const googleClientId = String(oauth?.googleClientId || '').trim()
  const appleClientId = String(oauth?.appleClientId || '').trim()

  useEffect(() => {
    if (!showGoogle || !googleClientId || !googleBtnRef.current) {
      setGsiReady(false)
      return
    }
    let active = true
    loadExternalScript('https://accounts.google.com/gsi/client', 'erp-google-gsi')
      .then(() => {
        if (!active || !window.google?.accounts?.id || !googleBtnRef.current) return
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          callback: async (resp) => {
            if (!resp.credential) return
            try {
              await oauthLogin({
                provider: 'google',
                idToken: resp.credential,
                guestWishlist: wishlist,
              })
              onSuccess()
            } catch (err) {
              onError(err instanceof Error ? err.message : t('Google sign-in failed.'))
            }
          },
        })
        googleBtnRef.current.innerHTML = ''
        window.google.accounts.id.renderButton(googleBtnRef.current, {
          theme: 'outline',
          size: 'large',
          width: 360,
          text: mode === 'register' ? 'signup_with' : 'continue_with',
        })
        setGsiReady(true)
      })
      .catch(() => setGsiReady(false))
    return () => {
      active = false
    }
  }, [showGoogle, googleClientId, mode, oauthLogin, wishlist, onSuccess, onError, t])

  if (!showGoogle && !showApple) return null

  const handleFallbackGoogleClick = () => {
    if (!googleClientId) {
      onError(t('Google Client ID is not configured yet in Storefront Builder.'))
      return
    }
    if (window.google?.accounts?.id?.prompt) {
      window.google.accounts.id.prompt()
    } else {
      onError(t('Google Sign-In script could not be loaded. Check your connection or ad blocker.'))
    }
  }

  const handleAppleSignIn = async () => {
    if (appleBusy) return
    if (!appleClientId) {
      onError(t('Apple Service ID is not configured yet in Storefront Builder.'))
      return
    }
    setAppleBusy(true)
    try {
      await loadExternalScript(
        'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js',
        'erp-apple-auth',
      )
      if (!window.AppleID?.auth) throw new Error(t('Apple Sign-In SDK unavailable.'))
      window.AppleID.auth.init({
        clientId: appleClientId,
        scope: 'name email',
        redirectURI: window.location.origin + window.location.pathname,
        usePopup: true,
      })
      const resp = await window.AppleID.auth.signIn()
      const idToken = resp?.authorization?.id_token
      if (!idToken) throw new Error(t('Apple Sign-In did not return a valid token.'))
      const first = resp?.user?.name?.firstName || ''
      const last = resp?.user?.name?.lastName || ''
      const fullName = `${first} ${last}`.trim() || undefined
      await oauthLogin({
        provider: 'apple',
        idToken,
        fullName,
        guestWishlist: wishlist,
      })
      onSuccess()
    } catch (err) {
      onError(err instanceof Error ? err.message : t('Apple sign-in failed.'))
    } finally {
      setAppleBusy(false)
    }
  }

  const googleLabel = mode === 'register' ? t('Sign up with Google') : t('Continue with Google')
  const appleLabel = mode === 'register' ? t('Sign up with Apple') : t('Continue with Apple')

  return (
    <div className="social-auth-block">
      <div className="social-auth-divider">
        <span>{t('Or continue with')}</span>
      </div>
      <div className="social-auth-buttons">
        {showGoogle && (
          <>
            <div
              ref={googleBtnRef}
              className="google-gsi-slot"
              style={{ display: gsiReady ? 'flex' : 'none', justifyContent: 'center' }}
            />
            {!gsiReady && (
              <button
                type="button"
                className="button secondary social-google-btn"
                onClick={handleFallbackGoogleClick}
              >
                <GoogleIcon />
                {googleLabel}
              </button>
            )}
          </>
        )}
        {showApple && (
          <button
            type="button"
            className="button secondary social-apple-btn"
            disabled={appleBusy}
            onClick={() => void handleAppleSignIn()}
          >
            <AppleIcon />
            {appleBusy ? t('Connecting to Apple…') : appleLabel}
          </button>
        )}
      </div>
    </div>
  )
}
