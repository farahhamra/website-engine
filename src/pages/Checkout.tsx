import { useText } from '../core/i18n/useText'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link } from '../components/StoreRouterLink'
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Check,
  CreditCard,
  ShieldCheck,
  Smartphone,
  Truck,
} from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { useCustomerAuth } from '../context/CustomerAuthContext'
import { EmptyState, Money } from '../components/Shared'
import { OrderSummary } from './Cart'
import { Dropdown } from '../components/Dropdown'
import {
  resolveLabelText,
  type Customer,
  type OrderResult,
  type PaymentMethodConfig,
  type ShippingRateOption,
} from '../core/schema'

function getEnabledPaymentMethods(config: ReturnType<typeof useStore>['config']): PaymentMethodConfig[] {
  const configured = config.checkout.paymentMethods
  if (configured && configured.length > 0) {
    return configured.filter((m) => m.enabled !== false)
  }
  return [
    {
      id: 'cod',
      kind: 'cod',
      label: 'Cash on Delivery',
      description: 'Pay in cash when your order arrives',
      feeMinor: 0,
      enabled: true,
    },
    {
      id: 'visa',
      kind: 'visa',
      label: 'Pay with Visa / Card',
      description: 'Secure card payment',
      feeMinor: 0,
      enabled: true,
    },
  ]
}

export default function Checkout() {
  const t = useText()
  const { cart, config, provider, clearCart, totals, setSelectedShippingAmount } = useStore()
  const { customer: signedInCustomer, sessionToken } = useCustomerAuth()

  const [customer, setCustomer] = useState<Customer>({
    name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    country: config.checkout.countries[0] || '',
  })
  const [shippingOptions, setShippingOptions] = useState<ShippingRateOption[]>([])
  const [selectedShippingId, setSelectedShippingId] = useState<string>('')
  const [loadingShipping, setLoadingShipping] = useState(false)

  const paymentMethods = useMemo(() => getEnabledPaymentMethods(config), [config])
  const [selectedPaymentId, setSelectedPaymentId] = useState<string>(
    () => paymentMethods[0]?.id || 'cod',
  )
  const [paymentReference, setPaymentReference] = useState('')
  const [errors, setErrors] = useState<Partial<Record<keyof Customer, string>>>({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<OrderResult | null>(null)
  const submitting = useRef(false)
  const request = useRef<AbortController | null>(null)
  const attempt = useRef({ fingerprint: '', key: '' })

  useEffect(() => {
    if (!signedInCustomer) return
    setCustomer((prev) => ({
      name: prev.name || signedInCustomer.fullName || '',
      email: prev.email || signedInCustomer.email || '',
      phone: prev.phone || signedInCustomer.phone || '',
      address: prev.address || signedInCustomer.defaultAddress || '',
      city: prev.city || signedInCustomer.defaultCity || '',
      country:
        prev.country ||
        (config.checkout.countries.includes(signedInCustomer.defaultCountry)
          ? signedInCustomer.defaultCountry
          : config.checkout.countries[0] || ''),
    }))
  }, [signedInCustomer, config.checkout.countries])

  useEffect(() => {
    if (!paymentMethods.some((m) => m.id === selectedPaymentId) && paymentMethods[0]) {
      setSelectedPaymentId(paymentMethods[0].id)
    }
  }, [paymentMethods, selectedPaymentId])

  useEffect(() => {
    if (!cart.length || !provider.quoteShipping) return
    const ctrl = new AbortController()
    setLoadingShipping(true)
    provider
      .quoteShipping(
        {
          country: customer.country,
          city: customer.city,
          subtotal: totals.subtotal,
          items: cart,
        },
        ctrl.signal,
      )
      .then((res) => {
        const opts = res.options || []
        setShippingOptions(opts)
        const current = opts.find((o) => o.id === selectedShippingId) || opts[0]
        if (current) {
          setSelectedShippingId(current.id)
          setSelectedShippingAmount(current.amount)
        }
      })
      .catch(() => {})
      .finally(() => setLoadingShipping(false))
    return () => ctrl.abort()
  }, [customer.country, totals.subtotal, cart.length, provider])

  useEffect(() => () => {
    request.current?.abort()
    setSelectedShippingAmount(null)
  }, [setSelectedShippingAmount])

  useEffect(() => {
    if (result) document.getElementById('confirmation-heading')?.focus()
  }, [result])

  const selectedPayment = paymentMethods.find((m) => m.id === selectedPaymentId) || paymentMethods[0]

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (submitting.current) return
    const clean = Object.fromEntries(
      Object.entries(customer).map(([key, value]) => [key, value.trim()]),
    ) as unknown as Customer
    const next: Partial<Record<keyof Customer, string>> = {}
    for (const key of Object.keys(clean) as (keyof Customer)[])
      if (!clean[key]) next[key] = t('Please complete this field.')
    if (clean.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean.email))
      next.email = t('Enter a valid email address.')
    if (clean.phone && !/^[+\d\s().-]{7,25}$/.test(clean.phone))
      next.phone = t('Enter a valid phone number.')
    if (!config.checkout.countries.includes(clean.country))
      next.country = t('Choose a delivery destination.')
    setErrors(next)
    if (Object.keys(next).length) {
      document.getElementById(`customer-${Object.keys(next)[0]}`)?.focus()
      return
    }
    submitting.current = true
    setBusy(true)
    setError('')
    const fingerprint = JSON.stringify({
      customer: clean,
      cart,
      shippingMethodId: selectedShippingId,
      paymentMethodId: selectedPaymentId,
    })
    if (attempt.current.fingerprint !== fingerprint)
      attempt.current = { fingerprint, key: crypto.randomUUID() }
    request.current = new AbortController()
    try {
      const order = await provider.placeOrder(
        {
          storeId: config.storeId,
          customer: clean,
          items: cart,
          idempotencyKey: attempt.current.key,
          shippingMethodId: selectedShippingId || undefined,
          paymentMethodId: selectedPaymentId || undefined,
          paymentReference: paymentReference.trim() || undefined,
          sessionToken: sessionToken || undefined,
        },
        request.current.signal,
      )
      setResult(order)
      clearCart()
      setSelectedShippingAmount(null)
    } catch (e) {
      if (!request.current.signal.aborted)
        setError(
          e instanceof Error ? t(e.message) : t('We couldn’t send your order. Please try again.'),
        )
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }

  if (result)
    return (
      <div className="confirmation page-width">
        <div className="confirmation-icon">
          <Check size={32} />
        </div>
        <span className="eyebrow">
          {result.status === 'demo' ? t('DEMO COMPLETE') : t('ORDER RECEIVED')}
        </span>
        <h1 id="confirmation-heading" tabIndex={-1}>
          {result.status === 'demo'
            ? t('A good choice, beautifully made.')
            : t('Thank you for your order.')}
        </h1>
        <p>{t(result.message)}</p>
        {result.paymentInstructions && (
          <div className="checkout-notice">
            <ShieldCheck size={20} />
            <div>
              <strong>{result.paymentMethodLabel || t('Payment instructions')}</strong>
              <p>{result.paymentInstructions}</p>
            </div>
          </div>
        )}
        <div className="order-reference">
          {t('Reference:')} <strong>{result.id}</strong>
        </div>
        <div className="account-actions-row">
          {result.paymentRedirectUrl && (
            <a
              href={result.paymentRedirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="button primary"
            >
              {t('Complete online payment')}
              <ArrowRight size={18} />
            </a>
          )}
          {signedInCustomer && (
            <Link to="/account/orders" className="button secondary">
              {t('View order history')}
            </Link>
          )}
          <Link to="/catalog" className="button primary">
            {t('Keep exploring')}
            <ArrowRight size={18} />
          </Link>
        </div>
      </div>
    )

  if (!cart.length)
    return (
      <EmptyState
        title={t('Your next favorite is waiting.')}
        text="Add something to your bag before checking out."
      />
    )

  const fields: {
    key: Exclude<keyof Customer, 'country'>
    label: string
    autocomplete: string
    type?: string
  }[] = [
    { key: 'name', label: t('Full name'), autocomplete: 'name' },
    { key: 'email', label: t('Email address'), autocomplete: 'email', type: 'email' },
    { key: 'phone', label: t('Phone number'), autocomplete: 'tel', type: 'tel' },
    { key: 'address', label: t('Street address'), autocomplete: 'street-address' },
    { key: 'city', label: t('City'), autocomplete: 'address-level2' },
  ]

  const accountsEnabled = config.customerAccounts?.enabled !== false

  return (
    <div className="page-width checkout-page">
      <Link className="back-link" to="/cart">
        <ArrowLeft size={16} />
        {t('Back to your bag')}
      </Link>
      <div className="page-intro">
        <span className="eyebrow">{t('ALMOST YOURS')}</span>
        <h1>{t('A few final details.')}</h1>
        <p>
          {accountsEnabled && !signedInCustomer ? (
            <>
              {t('Have an account?')}{' '}
              <Link to="/account/login?redirect=/checkout" className="text-link">
                {t('Sign in to prefill & track your order')}
              </Link>
            </>
          ) : provider.mode === 'mock' ? (
            t('Explore the checkout experience. No real purchase will be made.')
          ) : (
            t('Tell us where your order should go.')
          )}
        </p>
      </div>
      <div className="checkout-layout">
        <form onSubmit={submit} noValidate className="checkout-form">
          <h2>{t('1. Contact & delivery')}</h2>
          <fieldset disabled={busy}>
            <legend className="sr-only">{t('Customer information')}</legend>
            <div className="form-grid">
              {fields.map((field) => (
                <div className={field.key === 'address' ? 'full-width' : ''} key={field.key}>
                  <label htmlFor={`customer-${field.key}`}>{field.label}</label>
                  <input
                    id={`customer-${field.key}`}
                    name={field.key}
                    autoComplete={field.autocomplete}
                    type={field.type || 'text'}
                    maxLength={field.key === 'address' ? 300 : 150}
                    required
                    value={customer[field.key]}
                    aria-invalid={!!errors[field.key]}
                    aria-describedby={errors[field.key] ? `error-${field.key}` : undefined}
                    onChange={(e) =>
                      setCustomer((previous) => ({ ...previous, [field.key]: e.target.value }))
                    }
                  />
                  {errors[field.key] && (
                    <span className="field-error" id={`error-${field.key}`}>
                      {errors[field.key]}
                    </span>
                  )}
                </div>
              ))}
              <div>
                <label htmlFor="customer-country">{t('Country / region')}</label>
                <Dropdown
                  id="customer-country"
                  name="country"
                  required
                  disabled={busy}
                  value={customer.country}
                  invalid={!!errors.country}
                  describedBy={errors.country ? 'error-country' : undefined}
                  onValueChange={(value) =>
                    setCustomer((previous) => ({ ...previous, country: value }))
                  }
                  placeholder={t('Select destination')}
                  options={config.checkout.countries.map((value) => ({ value, label: value }))}
                />
                {errors.country && (
                  <span className="field-error" id="error-country">
                    {errors.country}
                  </span>
                )}
              </div>
            </div>
          </fieldset>

          {/* 2. Live Shipping Options */}
          <div className="checkout-section-block">
            <h2>{t('2. Shipping method')}</h2>
            {loadingShipping ? (
              <p className="muted-copy">{t('Calculating shipping rates…')}</p>
            ) : (
              <div className="option-cards-list" role="radiogroup" aria-label={t('Shipping method')}>
                {shippingOptions.map((opt) => {
                  const active = opt.id === selectedShippingId
                  return (
                    <label
                      key={opt.id}
                      className={`option-card ${active ? 'selected' : ''}`}
                    >
                      <input
                        type="radio"
                        name="shippingMethod"
                        checked={active}
                        onChange={() => {
                          setSelectedShippingId(opt.id)
                          setSelectedShippingAmount(opt.amount)
                        }}
                      />
                      <Truck size={18} />
                      <div className="option-card-copy">
                        <strong>{opt.label}</strong>
                        {(opt.description || opt.estimatedDelivery) && (
                          <span>
                            {[opt.description, opt.estimatedDelivery].filter(Boolean).join(' · ')}
                          </span>
                        )}
                      </div>
                      <strong className="option-card-price">
                        {opt.isFree ? t('Complimentary') : <Money amount={opt.amount} />}
                      </strong>
                    </label>
                  )
                })}
              </div>
            )}
          </div>

          {/* 3. Payment Method */}
          <div className="checkout-section-block">
            <h2>{t('3. Payment method')}</h2>
            <div className="option-cards-list" role="radiogroup" aria-label={t('Payment method')}>
              {paymentMethods.map((method) => {
                const active = method.id === selectedPaymentId
                const label = resolveLabelText(method.label, config.locale, method.id)
                const desc = method.description
                  ? resolveLabelText(method.description, config.locale, '')
                  : undefined
                const Icon =
                  method.kind === 'visa'
                    ? CreditCard
                    : method.kind === 'whish_money'
                      ? Smartphone
                      : Banknote
                return (
                  <label key={method.id} className={`option-card ${active ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={active}
                      onChange={() => setSelectedPaymentId(method.id)}
                    />
                    <Icon size={18} />
                    <div className="option-card-copy">
                      <strong>{label}</strong>
                      {desc && <span>{desc}</span>}
                    </div>
                  </label>
                )
              })}
            </div>

            {selectedPayment && (selectedPayment.instructions || selectedPayment.accountPhone) && (
              <div className="checkout-notice">
                <ShieldCheck size={20} />
                <div>
                  <strong>{resolveLabelText(selectedPayment.label, config.locale, selectedPayment.id)}</strong>
                  {selectedPayment.accountPhone && (
                    <p>
                      {t('Account / Phone')}: <strong>{selectedPayment.accountPhone}</strong>
                    </p>
                  )}
                  {selectedPayment.instructions && (
                    <p>{resolveLabelText(selectedPayment.instructions, config.locale, '')}</p>
                  )}
                </div>
              </div>
            )}

            {selectedPayment &&
              (selectedPayment.kind === 'whish_money' ||
                selectedPayment.kind === 'bank_transfer') && (
                <div className="auth-field" style={{ marginTop: '0.75rem' }}>
                  <label htmlFor="payment-ref">{t('Transfer reference (optional)')}</label>
                  <input
                    id="payment-ref"
                    type="text"
                    placeholder={t('e.g. Whish transaction ID')}
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                  />
                </div>
              )}
          </div>

          {error && (
            <p className="inline-error" role="alert">
              {error}
            </p>
          )}
          <button className="button primary checkout-submit" disabled={busy} type="submit">
            {busy
              ? t('Submitting…')
              : provider.mode === 'mock'
                ? t('Complete demo order')
                : t('Place order')}
            <ArrowRight size={18} />
          </button>
        </form>
        <OrderSummary checkout />
      </div>
    </div>
  )
}
