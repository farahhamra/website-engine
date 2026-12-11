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

export function SocialAuthButtons({
  onSuccess,
  onError,
}: {
  onSuccess: () => void
  onError: (message: string) => void
}) {
  const t = useText()
  const { config, wishlist } = useStore()
  const { oauthLogin } = useCustomerAuth()
  const googleBtnRef = useRef<HTMLDivElement>(null)
  const [appleBusy, setAppleBusy] = useState(false)

  const oauth = config.customerAccounts?.oauth
  const showGoogle = Boolean(oauth?.googleEnabled && oauth.googleClientId?.trim())
  const showApple = Boolean(oauth?.appleEnabled && oauth.appleClientId?.trim())

  useEffect(() => {
    if (!showGoogle || !oauth?.googleClientId || !googleBtnRef.current) return
    let active = true
    loadExternalScript('https://accounts.google.com/gsi/client', 'erp-google-gsi')
      .then(() => {
        if (!active || !window.google?.accounts?.id || !googleBtnRef.current) return
        window.google.accounts.id.initialize({
          client_id: oauth.googleClientId!.trim(),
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
          text: 'continue_with',
        })
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [showGoogle, oauth?.googleClientId, oauthLogin, wishlist, onSuccess, onError, t])

  if (!showGoogle && !showApple) return null

  const handleAppleSignIn = async () => {
    if (!oauth?.appleClientId || appleBusy) return
    setAppleBusy(true)
    try {
      await loadExternalScript(
        'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js',
        'erp-apple-auth',
      )
      if (!window.AppleID?.auth) throw new Error(t('Apple Sign-In SDK unavailable.'))
      window.AppleID.auth.init({
        clientId: oauth.appleClientId.trim(),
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

  return (
    <div className="social-auth-block">
      <div className="social-auth-divider">
        <span>{t('Or continue with')}</span>
      </div>
      <div className="social-auth-buttons">
        {showGoogle && <div ref={googleBtnRef} className="google-gsi-slot" />}
        {showApple && (
          <button
            type="button"
            className="button secondary social-apple-btn"
            disabled={appleBusy}
            onClick={() => void handleAppleSignIn()}
          >
            {appleBusy ? t('Connecting to Apple…') : t('Continue with Apple')}
          </button>
        )}
      </div>
    </div>
  )
}
