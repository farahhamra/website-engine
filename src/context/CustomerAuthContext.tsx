import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import type { CustomerProfile, DataProvider, WishlistEntry } from '../core/schema'

interface CustomerAuthContextValue {
  customer: CustomerProfile | null
  sessionToken: string | null
  loading: boolean
  login: (email: string, password: string, guestWishlist?: WishlistEntry[]) => Promise<CustomerProfile>
  register: (input: {
    fullName: string
    email: string
    password: string
    phone?: string
    defaultAddress?: string
    defaultCity?: string
    defaultCountry?: string
    postalCode?: string
    guestWishlist?: WishlistEntry[]
  }) => Promise<CustomerProfile>
  requestOtp: (input: {
    email: string
    purpose: 'register' | 'reset_password'
    fullName?: string
    password?: string
    phone?: string
    defaultAddress?: string
    defaultCity?: string
    defaultCountry?: string
    postalCode?: string
  }) => Promise<{ sent: boolean; expiresInSeconds: number; message: string; devCode?: string }>
  verifyOtp: (input: {
    email: string
    code: string
    purpose: 'register'
    guestWishlist?: WishlistEntry[]
  }) => Promise<CustomerProfile>
  resetPassword: (input: {
    email: string
    code: string
    newPassword: string
  }) => Promise<{ success: boolean; message: string }>
  oauthLogin: (input: {
    provider: 'google' | 'apple'
    idToken: string
    fullName?: string
    guestWishlist?: WishlistEntry[]
  }) => Promise<CustomerProfile>
  logout: () => Promise<void>
  updateProfile: (
    patch: Partial<
      Pick<
        CustomerProfile,
        'fullName' | 'phone' | 'defaultAddress' | 'defaultCity' | 'defaultCountry' | 'postalCode'
      >
    >,
  ) => Promise<CustomerProfile>
}

const CustomerAuthContext = createContext<CustomerAuthContextValue | null>(null)

export function CustomerAuthProvider({
  storeId,
  provider,
  snapshot,
  children,
}: {
  storeId: string
  provider: DataProvider
  snapshot?: boolean
  children: ReactNode
}) {
  const storageKey = `electroerp:customer-session:${storeId}`
  const [sessionToken, setSessionToken] = useState<string | null>(() => {
    if (snapshot || typeof window === 'undefined') return null
    try {
      return localStorage.getItem(storageKey)
    } catch {
      return null
    }
  })
  const [customer, setCustomer] = useState<CustomerProfile | null>(null)
  const [loading, setLoading] = useState<boolean>(Boolean(sessionToken))

  useEffect(() => {
    if (!sessionToken || snapshot || !provider.getCustomerSession) {
      setLoading(false)
      return
    }
    const ctrl = new AbortController()
    setLoading(true)
    provider
      .getCustomerSession(sessionToken, ctrl.signal)
      .then((res) => {
        if (res.customer) {
          setCustomer(res.customer)
        } else {
          setCustomer(null)
          setSessionToken(null)
          try {
            localStorage.removeItem(storageKey)
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {
        // Keep session token on transient network error
      })
      .finally(() => setLoading(false))
    return () => ctrl.abort()
  }, [sessionToken, snapshot, provider, storageKey])

  const persistToken = useCallback(
    (token: string | null) => {
      setSessionToken(token)
      try {
        if (token) localStorage.setItem(storageKey, token)
        else localStorage.removeItem(storageKey)
      } catch {
        // ignore
      }
    },
    [storageKey],
  )

  const login = useCallback(
    async (email: string, password: string, guestWishlist?: WishlistEntry[]) => {
      if (!provider.loginCustomer) throw new Error('Customer login is not available.')
      const res = await provider.loginCustomer({ email, password, guestWishlist })
      persistToken(res.sessionToken)
      setCustomer(res.customer)
      return res.customer
    },
    [provider, persistToken],
  )

  const register = useCallback(
    async (input: {
      fullName: string
      email: string
      password: string
      phone?: string
      defaultAddress?: string
      defaultCity?: string
      defaultCountry?: string
      postalCode?: string
      guestWishlist?: WishlistEntry[]
    }) => {
      if (!provider.registerCustomer) throw new Error('Customer registration is not available.')
      const res = await provider.registerCustomer(input)
      persistToken(res.sessionToken)
      setCustomer(res.customer)
      return res.customer
    },
    [provider, persistToken],
  )

  const requestOtp = useCallback(
    async (input: {
      email: string
      purpose: 'register' | 'reset_password'
      fullName?: string
      password?: string
      phone?: string
      defaultAddress?: string
      defaultCity?: string
      defaultCountry?: string
      postalCode?: string
    }) => {
      if (!provider.requestOtp) throw new Error('Email OTP is not available.')
      return provider.requestOtp(input)
    },
    [provider],
  )

  const verifyOtp = useCallback(
    async (input: {
      email: string
      code: string
      purpose: 'register'
      guestWishlist?: WishlistEntry[]
    }) => {
      if (!provider.verifyOtp) throw new Error('OTP verification is not available.')
      const res = await provider.verifyOtp(input)
      persistToken(res.sessionToken)
      setCustomer(res.customer)
      return res.customer
    },
    [provider, persistToken],
  )

  const resetPassword = useCallback(
    async (input: { email: string; code: string; newPassword: string }) => {
      if (!provider.resetPassword) throw new Error('Password reset is not available.')
      return provider.resetPassword(input)
    },
    [provider],
  )

  const oauthLogin = useCallback(
    async (input: {
      provider: 'google' | 'apple'
      idToken: string
      fullName?: string
      guestWishlist?: WishlistEntry[]
    }) => {
      if (!provider.oauthLogin) throw new Error('Social sign-in is not available.')
      const res = await provider.oauthLogin(input)
      persistToken(res.sessionToken)
      setCustomer(res.customer)
      return res.customer
    },
    [provider, persistToken],
  )

  const logout = useCallback(async () => {
    if (sessionToken && provider.logoutCustomer) {
      try {
        await provider.logoutCustomer(sessionToken)
      } catch {
        // ignore logout network errors
      }
    }
    persistToken(null)
    setCustomer(null)
  }, [provider, sessionToken, persistToken])

  const updateProfile = useCallback(
    async (
      patch: Partial<
        Pick<
          CustomerProfile,
          'fullName' | 'phone' | 'defaultAddress' | 'defaultCity' | 'defaultCountry' | 'postalCode'
        >
      >,
    ) => {
      if (!sessionToken || !provider.updateCustomerProfile) {
        throw new Error('Please sign in to update your profile.')
      }
      const res = await provider.updateCustomerProfile(sessionToken, patch)
      setCustomer(res.customer)
      return res.customer
    },
    [provider, sessionToken],
  )

  return (
    <CustomerAuthContext.Provider
      value={{
        customer,
        sessionToken,
        loading,
        login,
        register,
        requestOtp,
        verifyOtp,
        resetPassword,
        oauthLogin,
        logout,
        updateProfile,
      }}
    >
      {children}
    </CustomerAuthContext.Provider>
  )
}

export function useCustomerAuth() {
  const ctx = useContext(CustomerAuthContext)
  if (!ctx) throw new Error('CustomerAuthProvider is missing')
  return ctx
}
