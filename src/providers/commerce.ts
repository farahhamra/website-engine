import {
  resolveLabelText,
  type CustomerOrder,
  type CustomerProfile,
  type DataProvider,
  type ShippingRateOption,
  type StoreData,
  type WishlistEntry,
} from '../core/schema'

export interface CommerceBootstrapUrls {
  shippingRatesUrl?: string
  authLoginUrl?: string
  authRegisterUrl?: string
  authRequestOtpUrl?: string
  authVerifyOtpUrl?: string
  authResetPasswordUrl?: string
  authOAuthUrl?: string
  authLogoutUrl?: string
  authSessionUrl?: string
  profileUrl?: string
  customerOrdersUrl?: string
  wishlistUrl?: string
}

async function fetchJson(
  url: string,
  signal?: AbortSignal,
  init?: RequestInit,
): Promise<any> {
  const response = await fetch(url, {
    ...init,
    signal,
    headers: { Accept: 'application/json', ...init?.headers },
  })
  const text = await response.text()
  const payload = text ? JSON.parse(text) : {}
  if (!response.ok) {
    const msg = payload?.message || payload?.error?.message || `Request failed (${response.status})`
    throw new Error(msg)
  }
  return payload
}

function getMockKey(storeId: string, suffix: string) {
  return `electroerp:mock:${storeId}:${suffix}`
}

function readMockJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeMockJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore storage failures
  }
}

export function computeLocalShippingOptions(
  store: StoreData | undefined,
  country: string,
  subtotal: number,
): ShippingRateOption[] {
  const checkout = store?.config.checkout
  const locale = store?.config.locale || 'en-US'
  if (!checkout) return []
  const configured =
    checkout.shippingMethods && checkout.shippingMethods.length > 0
      ? checkout.shippingMethods.filter((m) => m.enabled !== false)
      : [
          {
            id: 'standard',
            label: 'Standard Delivery',
            description: 'Tracked door-to-door delivery',
            estimatedDays: '2–4 business days',
            rateMinor: checkout.shippingFee,
            freeAboveMinor: checkout.freeShippingThreshold,
            enabled: true,
          },
        ]

  const normCountry = country.trim().toLowerCase()
  const matched = configured.filter((m) => {
    if (!normCountry || !m.countries?.length) return true
    return m.countries.some((c) => c.trim().toLowerCase() === normCountry)
  })
  const list = matched.length > 0 ? matched : configured
  return list.map((m) => {
    const freeAt = m.freeAboveMinor ?? checkout.freeShippingThreshold
    const isFree = m.rateMinor === 0 || (freeAt !== undefined && subtotal >= freeAt)
    return {
      id: m.id,
      label: resolveLabelText(m.label, locale, m.id),
      description: m.description ? resolveLabelText(m.description, locale, '') : undefined,
      estimatedDelivery: m.estimatedDays,
      amount: isFree ? 0 : m.rateMinor,
      isFree,
    }
  })
}

export function attachCommerceProvider(params: {
  provider: DataProvider
  mode: 'mock' | 'api'
  urls: CommerceBootstrapUrls
  resolve: (url: string) => string
  getCurrentStore: () => StoreData | undefined
}) {
  const { provider, mode, urls, resolve, getCurrentStore } = params
  const storeId = () => getCurrentStore()?.config.storeId || 'demo'

  provider.quoteShipping = async (input, signal) => {
    if (mode === 'api' && urls.shippingRatesUrl) {
      return fetchJson(resolve(urls.shippingRatesUrl), signal, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      })
    }
    return { options: computeLocalShippingOptions(getCurrentStore(), input.country, input.subtotal) }
  }

  provider.registerCustomer = async (input, signal) => {
    if (mode === 'api' && urls.authRegisterUrl) {
      return fetchJson(resolve(urls.authRegisterUrl), signal, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      })
    }
    const profile: CustomerProfile = {
      id: Date.now(),
      email: input.email.trim().toLowerCase(),
      fullName: input.fullName.trim(),
      phone: input.phone || '',
      defaultAddress: input.defaultAddress || '',
      defaultCity: input.defaultCity || '',
      defaultCountry: input.defaultCountry || '',
      postalCode: input.postalCode || '',
      createdAt: new Date().toISOString(),
    }
    const token = `mock-${crypto.randomUUID()}`
    writeMockJson(getMockKey(storeId(), 'customer'), profile)
    if (input.guestWishlist?.length) {
      writeMockJson(getMockKey(storeId(), 'wishlist'), input.guestWishlist)
    }
    return { sessionToken: token, customer: profile }
  }

  provider.loginCustomer = async (input, signal) => {
    if (mode === 'api' && urls.authLoginUrl) {
      return fetchJson(resolve(urls.authLoginUrl), signal, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      })
    }
    const existing = readMockJson<CustomerProfile | null>(getMockKey(storeId(), 'customer'), null)
    const profile: CustomerProfile = existing || {
      id: 1,
      email: input.email.trim().toLowerCase(),
      fullName: input.email.split('@')[0] || 'Demo Shopper',
      phone: '',
      defaultAddress: '',
      defaultCity: '',
      defaultCountry: getCurrentStore()?.config.checkout.countries[0] || '',
      postalCode: '',
      createdAt: new Date().toISOString(),
    }
    writeMockJson(getMockKey(storeId(), 'customer'), profile)
    return { sessionToken: `mock-${crypto.randomUUID()}`, customer: profile }
  }

  provider.resetPassword = async (input, signal) => {
    if (mode === 'api' && urls.authResetPasswordUrl) {
      return fetchJson(resolve(urls.authResetPasswordUrl), signal, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      })
    }
    const pending = readMockJson<any>(getMockKey(storeId(), 'otp'), null)
    if (input.code !== (pending?.code || '123456')) {
      throw new Error('Invalid verification code (demo code is 123456).')
    }
    return {
      success: true,
      message: 'Your password has been reset. You can now sign in with your new password.',
    }
  }

  provider.requestOtp = async (input, signal) => {
    if (mode === 'api' && urls.authRequestOtpUrl) {
      return fetchJson(resolve(urls.authRequestOtpUrl), signal, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      })
    }
    const devCode = '123456'
    writeMockJson(getMockKey(storeId(), 'otp'), { ...input, code: devCode })
    return {
      sent: true,
      expiresInSeconds: 600,
      message: 'Demo OTP generated (use 123456).',
      devCode,
    }
  }

  provider.verifyOtp = async (input, signal) => {
    if (mode === 'api' && urls.authVerifyOtpUrl) {
      return fetchJson(resolve(urls.authVerifyOtpUrl), signal, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      })
    }
    const pending = readMockJson<any>(getMockKey(storeId(), 'otp'), null)
    if (input.code !== (pending?.code || '123456')) {
      throw new Error('Invalid verification code (demo code is 123456).')
    }
    const profile: CustomerProfile = {
      id: Date.now(),
      email: input.email.trim().toLowerCase(),
      fullName: pending?.fullName || input.email.split('@')[0] || 'Demo Shopper',
      phone: pending?.phone || '',
      defaultAddress: pending?.defaultAddress || '',
      defaultCity: pending?.defaultCity || '',
      defaultCountry: pending?.defaultCountry || '',
      postalCode: pending?.postalCode || '',
      createdAt: new Date().toISOString(),
    }
    writeMockJson(getMockKey(storeId(), 'customer'), profile)
    return { sessionToken: `mock-${crypto.randomUUID()}`, customer: profile }
  }

  provider.resetPassword = async (input, signal) => {
    if (mode === 'api' && urls.authResetPasswordUrl) {
      return fetchJson(resolve(urls.authResetPasswordUrl), signal, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      })
    }
    const pending = readMockJson<any>(getMockKey(storeId(), 'otp'), null)
    if (input.code !== (pending?.code || '123456')) {
      throw new Error('Invalid verification code (demo code is 123456).')
    }
    return {
      success: true,
      message: 'Your password has been reset. You can now sign in with your new password.',
    }
  }

  provider.oauthLogin = async (input, signal) => {
    if (mode === 'api' && urls.authOAuthUrl) {
      return fetchJson(resolve(urls.authOAuthUrl), signal, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      })
    }
    const profile: CustomerProfile = {
      id: Date.now(),
      email: `${input.provider}-demo@example.com`,
      fullName: input.fullName || `${input.provider.toUpperCase()} Demo User`,
      phone: '',
      defaultAddress: '',
      defaultCity: '',
      defaultCountry: '',
      postalCode: '',
      createdAt: new Date().toISOString(),
    }
    writeMockJson(getMockKey(storeId(), 'customer'), profile)
    return { sessionToken: `mock-${crypto.randomUUID()}`, customer: profile }
  }

  provider.resetPassword = async (input, signal) => {
    if (mode === 'api' && urls.authResetPasswordUrl) {
      return fetchJson(resolve(urls.authResetPasswordUrl), signal, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      })
    }
    const pending = readMockJson<any>(getMockKey(storeId(), 'otp'), null)
    if (input.code !== (pending?.code || '123456')) {
      throw new Error('Invalid verification code (demo code is 123456).')
    }
    return {
      success: true,
      message: 'Your password has been reset. You can now sign in with your new password.',
    }
  }

  provider.logoutCustomer = async (sessionToken, signal) => {
    if (mode === 'api' && urls.authLogoutUrl) {
      await fetchJson(resolve(urls.authLogoutUrl), signal, {
        method: 'POST',
        headers: { 'X-Storefront-Session': sessionToken },
      })
    }
  }

  provider.getCustomerSession = async (sessionToken, signal) => {
    if (mode === 'api' && urls.authSessionUrl) {
      return fetchJson(resolve(urls.authSessionUrl), signal, {
        headers: { 'X-Storefront-Session': sessionToken },
      })
    }
    const customer = readMockJson<CustomerProfile | null>(getMockKey(storeId(), 'customer'), null)
    return { customer }
  }

  provider.updateCustomerProfile = async (sessionToken, patch, signal) => {
    if (mode === 'api' && urls.profileUrl) {
      return fetchJson(resolve(urls.profileUrl), signal, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-Storefront-Session': sessionToken,
        },
        body: JSON.stringify(patch),
      })
    }
    const current = readMockJson<CustomerProfile | null>(getMockKey(storeId(), 'customer'), null)
    const updated: CustomerProfile = {
      id: current?.id ?? 1,
      email: current?.email ?? 'demo@example.com',
      fullName: patch.fullName ?? current?.fullName ?? 'Demo Shopper',
      phone: patch.phone ?? current?.phone ?? '',
      defaultAddress: patch.defaultAddress ?? current?.defaultAddress ?? '',
      defaultCity: patch.defaultCity ?? current?.defaultCity ?? '',
      defaultCountry: patch.defaultCountry ?? current?.defaultCountry ?? '',
      postalCode: patch.postalCode ?? current?.postalCode ?? '',
      createdAt: current?.createdAt ?? new Date().toISOString(),
    }
    writeMockJson(getMockKey(storeId(), 'customer'), updated)
    return { customer: updated }
  }

  provider.getWishlist = async (sessionToken, signal) => {
    if (mode === 'api' && urls.wishlistUrl) {
      return fetchJson(resolve(urls.wishlistUrl), signal, {
        headers: { 'X-Storefront-Session': sessionToken },
      })
    }
    return { items: readMockJson<WishlistEntry[]>(getMockKey(storeId(), 'wishlist'), []) }
  }

  provider.addWishlistItem = async (sessionToken, item, signal) => {
    if (mode === 'api' && urls.wishlistUrl) {
      return fetchJson(resolve(urls.wishlistUrl), signal, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Storefront-Session': sessionToken,
        },
        body: JSON.stringify(item),
      })
    }
    const items = readMockJson<WishlistEntry[]>(getMockKey(storeId(), 'wishlist'), [])
    const next = items.some((i) => i.productId === item.productId)
      ? items
      : [{ ...item, createdAt: new Date().toISOString() }, ...items]
    writeMockJson(getMockKey(storeId(), 'wishlist'), next)
    return { items: next }
  }

  provider.removeWishlistItem = async (sessionToken, productId, signal) => {
    if (mode === 'api' && urls.wishlistUrl) {
      return fetchJson(`${resolve(urls.wishlistUrl)}/${encodeURIComponent(productId)}`, signal, {
        method: 'DELETE',
        headers: { 'X-Storefront-Session': sessionToken },
      })
    }
    const items = readMockJson<WishlistEntry[]>(getMockKey(storeId(), 'wishlist'), [])
    const next = items.filter((i) => i.productId !== productId)
    writeMockJson(getMockKey(storeId(), 'wishlist'), next)
    return { items: next }
  }

  provider.listCustomerOrders = async (sessionToken, signal) => {
    if (mode === 'api' && urls.customerOrdersUrl) {
      return fetchJson(resolve(urls.customerOrdersUrl), signal, {
        headers: { 'X-Storefront-Session': sessionToken },
      })
    }
    return { orders: readMockJson<CustomerOrder[]>(getMockKey(storeId(), 'orders'), []) }
  }
}

export function recordMockOrder(storeId: string, order: CustomerOrder) {
  const key = getMockKey(storeId, 'orders')
  const existing = readMockJson<CustomerOrder[]>(key, [])
  writeMockJson(key, [order, ...existing].slice(0, 50))
}
