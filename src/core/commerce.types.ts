import { z } from 'zod'

const amount = z.number().int().nonnegative()
const localizableOrString = z.union([
  z.string(),
  z.object({ values: z.record(z.string(), z.string()) }),
])

export const shippingMethodSchema = z.object({
  id: z.string().min(1),
  label: localizableOrString,
  description: localizableOrString.optional(),
  estimatedDays: z.string().optional(),
  rateMinor: amount,
  freeAboveMinor: amount.optional(),
  countries: z.array(z.string()).optional(),
  enabled: z.boolean().default(true),
})

export const paymentMethodSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(['visa', 'whish_money', 'cod', 'bank_transfer', 'pickup']),
  label: localizableOrString,
  description: localizableOrString.optional(),
  instructions: localizableOrString.optional(),
  accountPhone: z.string().optional(),
  hostedCheckoutUrl: z.string().optional(),
  feeMinor: amount.optional().default(0),
  enabled: z.boolean().default(true),
})

export const customerOAuthSchema = z.object({
  googleEnabled: z.boolean().default(false),
  googleClientId: z.string().optional().default(''),
  appleEnabled: z.boolean().default(false),
  appleClientId: z.string().optional().default(''),
})

export const customerAccountsSchema = z.object({
  enabled: z.boolean().default(true),
  allowRegistration: z.boolean().default(true),
  allowGuestCheckout: z.boolean().default(true),
  enableWishlist: z.boolean().default(true),
  enableOrderHistory: z.boolean().default(true),
  requireEmailOtp: z.boolean().optional().default(false),
  allowOtpLogin: z.boolean().optional().default(true),
  oauth: customerOAuthSchema.optional(),
})

export type ShippingMethodConfig = z.infer<typeof shippingMethodSchema>
export type PaymentMethodConfig = z.infer<typeof paymentMethodSchema>
export type CustomerAccountsConfig = z.infer<typeof customerAccountsSchema>

export interface ShippingRateOption {
  id: string
  label: string
  description?: string
  estimatedDelivery?: string
  amount: number
  isFree: boolean
}

export interface CustomerProfile {
  id: number | string
  email: string
  fullName: string
  phone: string
  defaultAddress: string
  defaultCity: string
  defaultCountry: string
  postalCode: string
  createdAt: string
}

export interface WishlistEntry {
  productId: string
  variantId?: string
  createdAt?: string
}

export interface CustomerOrderLine {
  productId: string
  variantId: string
  sku: string
  name: string
  variantLabel?: string
  image?: string
  quantity: number
  unitPrice: number
  lineTotal: number
}

export interface CustomerOrder {
  id: string
  orderNumber: string
  status: string
  paymentMethodId: string
  paymentMethodLabel: string
  paymentStatus: string
  paymentReference?: string | null
  shippingMethodId: string
  shippingMethodLabel: string
  currency: string
  subtotal: number
  shipping: number
  tax: number
  total: number
  customer: Record<string, unknown>
  items: CustomerOrderLine[]
  createdAt: string
  updatedAt: string
}

export function resolveLabelText(
  value: string | { values: Record<string, string> } | undefined,
  locale = 'en-US',
  fallback = '',
): string {
  if (!value) return fallback
  if (typeof value === 'string') return value
  if (value.values) {
    return (
      value.values[locale] ||
      value.values[locale.split('-')[0]] ||
      Object.values(value.values)[0] ||
      fallback
    )
  }
  return fallback
}
