import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

import {
  FiCheck,
  FiTruck,
  FiCreditCard,
  FiPackage,
  FiLock,
  FiMapPin,
  FiChevronRight,
  FiExternalLink,
} from 'react-icons/fi';

import PageHeader from '../components/PageHeader';
import { useStore } from '../context/StoreContext';
import { moneyExact } from '../lib/format';
import { ordersApi, paymentsApi } from '../lib/resources';
import { calcPaymentBreakdown, prettyLink } from '../lib/payment';
import { getBulkDiscountPerUnit } from '../lib/pricing';
import { resolveImageUrl } from '../lib/api';
import { useSiteContent } from '../hooks/useStoreData';
import { createWhatsAppLink, getWhatsAppDestination } from '../lib/whatsapp';

const STEPS = [
  {
    label: 'Address',
    icon: FiMapPin,
  },
  {
    label: 'Shipping',
    icon: FiTruck,
  },
  {
    label: 'Payment',
    icon: FiCreditCard,
  },
  {
    label: 'Review',
    icon: FiPackage,
  },
];

/*
 * Payment options are built from the live admin config (GET /payments/options):
 * PayPal and Hold LLC (Airwallex) are external USD payment links; Cash on Delivery
 * appears only if enabled in Settings. Links, fee % and currency are never hardcoded.
 *
 * Link-based methods can't be confirmed automatically, so the order is created as
 * "pending" and an admin marks it Paid after verifying the payment.
 */
const METHOD_META = {
  paypal: { icon: FiCreditCard, title: 'PayPal', sub: (m) => `Pay in USD via PayPal · ${m.feePercent}% PayPal fee applies` },
  hold_llc: { icon: FiCreditCard, title: 'Hold LLC', sub: () => 'Pay in USD via Airwallex secure payment link' },
};

function buildPaymentOptions(config) {
  if (!config || !config.currencyConfigured) return [];
  const list = (config.methods || [])
    .filter((m) => m.enabled && METHOD_META[m.id])
    .map((m) => ({ id: m.id, title: METHOD_META[m.id].title, sub: METHOD_META[m.id].sub(m), icon: METHOD_META[m.id].icon, link: m.link, feePercent: m.feePercent || 0 }));
  if (config.codEnabled) list.push({ id: 'cod', title: 'Cash on Delivery', sub: 'Pay when your order arrives', icon: FiPackage, link: '', feePercent: 0 });
  return list;
}

const emptyAddress = {
  fullName: '',
  phone: '',
  email: '',
  line1: '',
  city: '',
  state: '',
  pincode: '',
  country: 'India',
};

export default function Checkout() {
  const {
    cart,
    cartSubtotal,
    cartMrpTotal,
    cartBulkDiscount,
    netSubtotal,
    user,
    appliedCoupon,
    clearCart,
    clearCoupon,
    showError,
    getShippingCharge,
    getTax,
    settings,
  } = useStore();

  const navigate = useNavigate();
  const { siteContent } = useSiteContent();
  const checkoutWhatsApp = createWhatsAppLink(
    getWhatsAppDestination(siteContent, 'checkout'),
    'Hello, I need help with checkout.',
  );

  const [step, setStep] = useState(0);

  const [address, setAddress] = useState(emptyAddress);

  const [shipMethod, setShipMethod] = useState('standard');

  const [payMethod, setPayMethod] = useState('');

  const [payConfig, setPayConfig] = useState(null);
  const [payConfigError, setPayConfigError] = useState('');

  const [placing, setPlacing] = useState(false);

  const [formError, setFormError] = useState('');

  const [selectedSavedId, setSelectedSavedId] = useState(null);

  const [showNewForm, setShowNewForm] = useState(false);

  /*
   * Load live payment options (links, PayPal fee %, currency) from the backend.
   */
  useEffect(() => {
    let cancelled = false;
    paymentsApi
      .options()
      .then((res) => {
        if (cancelled) return;
        setPayConfig(res.data);
        const options = buildPaymentOptions(res.data);
        setPayMethod((current) => (options.some((o) => o.id === current) ? current : options[0]?.id || ''));
      })
      .catch(() => !cancelled && setPayConfigError('Could not load payment options. Please refresh the page.'));
    return () => {
      cancelled = true;
    };
  }, []);

  const paymentOptions = buildPaymentOptions(payConfig);
  const selectedOption = paymentOptions.find((o) => o.id === payMethod);
  const currencyConfigured = payConfig?.currencyConfigured === true;
  const conversionRate = Number(payConfig?.conversionRate || 0);
  const checkoutMoney = (amount) => (
    currencyConfigured
      ? moneyExact(Number(amount) * conversionRate, payConfig.currency || 'USD')
      : '—'
  );

  /*
   * Saved addresses
   */
  const savedAddresses = user?.addresses?.length
    ? user.addresses
    : user?.address
    ? [{ id: 'default', ...user.address }]
    : [];

  /*
   * Automatically select saved address.
   */
  useEffect(() => {
    if (savedAddresses.length === 1) {
      applySavedAddress(savedAddresses[0]);
    } else if (savedAddresses.length === 0) {
      setShowNewForm(true);
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  /*
   * Apply saved address.
   */
  function applySavedAddress(saved) {
    setAddress({
      fullName: saved.fullName || user?.name || '',
      phone: saved.phone || '',
      email: saved.email || user?.email || '',
      line1: saved.line1 || saved.address1 || '',
      city: saved.city || '',
      state: saved.state || '',
      pincode: saved.pincode || saved.zip || '',
      country: saved.country || 'India',
    });

    setSelectedSavedId(saved.id || saved._id || 'default');

    setShowNewForm(false);

    setFormError('');
  }

  /*
   * Shipping calculation — reads live from admin Settings (Settings ->
   * Shipping) via StoreContext, instead of ever being hardcoded here.
   */
  const shippingCost = getShippingCharge(shipMethod);

  /*
   * Coupon discount.
   */
  const discountAmount = appliedCoupon?.discount || 0;

  /*
   * Taxable amount = subtotal, after the bulk-quantity discount and the
   * coupon, before shipping. Tax rate itself comes from admin Settings.
   */
  const taxableAmount = Math.max(0, netSubtotal - discountAmount);
  const taxAmount = getTax(taxableAmount);

  /*
   * Final payable amount.
   */
  const total = taxableAmount + shippingCost + taxAmount;

  /*
   * PayPal fee (percentage comes from admin Settings). Order amount, fee and
   * payable amount are shown separately; the backend recalculates the same
   * figures when the order is created.
   */
  const breakdown = calcPaymentBreakdown(
    currencyConfigured ? total * conversionRate : 0,
    selectedOption?.feePercent || 0
  );
  const payable = breakdown.payableAmount;

  /*
   * Update address field.
   */
  function updateField(field, value) {
    setAddress((current) => ({
      ...current,
      [field]: value,
    }));
  }

  /*
   * Validate address.
   */
  function addressValid() {
    return Boolean(
      address.fullName &&
        address.phone &&
        address.line1 &&
        address.city &&
        address.state &&
        address.pincode
    );
  }

  /*
   * Create order. For "online" payment, redirect the customer to the
   * payment link page afterwards — order stays pending/unpaid until
   * an admin confirms the payment manually.
   */
  async function placeOrder() {
    if (placing) return;

    if (!selectedOption) {
      setFormError(payConfig?.configurationMessage || 'Please select an available payment method.');
      return;
    }

    setPlacing(true);
    setFormError('');

    try {
      /*
       * Create our own store order first.
       */
      const res = await ordersApi.create({
        customerName: address.fullName,

        customerEmail: address.email,

        customerPhone: address.phone,

        items: cart.map((item) => {
          const unitPrice =
            item.mrp && item.mrp > item.price
              ? item.mrp
              : item.price;

          // Per-unit discount — do NOT multiply by quantity here.
          // The backend (order.service.js) computes finalPrice as
          // (unitPrice - discount) per unit, then multiplies by quantity
          // itself to get `total`. Sending an already-multiplied discount
          // double-applies the quantity and produces negative totals.
          //
          // Two components stack here: the product-level MRP discount
          // (unitPrice - item.price), plus the bulk/wholesale quantity-tier
          // discount from lib/pricing.js (same tiers shown on Product Detail
          // and totalled in StoreContext's cartBulkDiscount) — so the price
          // charged always matches what the customer was shown.
          const bulkDiscountPerUnit = getBulkDiscountPerUnit(item.price, item.qty);
          const discountPerUnit = (unitPrice - item.price) + bulkDiscountPerUnit;
          const finalPrice = unitPrice - discountPerUnit;

          return {
            productId: item.id,

            productName: item.name,

            sku: item.sku || item.id,

            image: item.image,

            variant: {
              length: item.length
                ? `${item.length} inch`
                : undefined,

              colour: item.color || undefined,

              texture: item.hairType || undefined,
            },

            quantity: item.qty,

            unitPrice,

            discount: discountPerUnit,

            finalPrice,

            total: finalPrice * item.qty,
          };
        }),

        billingAddress: {
          ...address,
          line2: address.line2 || '',
          landmark: address.landmark || '',
        },

        shippingAddress: {
          ...address,
          line2: address.line2 || '',
          landmark: address.landmark || '',
        },

        pricing: {
          subtotal: cartMrpTotal,

          productDiscount:
            (cartMrpTotal - cartSubtotal) + cartBulkDiscount,

          couponDiscount: discountAmount,

          shippingCharge: shippingCost,

          tax: taxAmount,
          taxRate: settings.taxRate || 0,

          grandTotal: total,
        },

        payment: {
          method: payMethod,
        },

        shipping: {
          method: shipMethod,
        },

        // Validator (order.validator.js) reads these as flat top-level
        // fields, not nested under payment/shipping — sending both keeps
        // it working regardless of which one the backend actually reads.
        paymentMethod: payMethod,
        shippingMethod: shipMethod,

        couponCode: appliedCoupon?.code,
      });

      const order = res.data;

      /*
       * COD — no online payment step needed.
       */
      if (payMethod === 'cod') {
        clearCart();

        clearCoupon();

        navigate('/order-confirmation', {
          state: {
            orderNumber: order.orderNumber,
          },
        });

        return;
      }

      /*
       * PayPal / Hold LLC — the order is saved as pending. The confirmation page
       * shows the payment link and exact amounts; nothing is marked paid until
       * an admin verifies the payment.
       */
      clearCart();

      clearCoupon();

      navigate('/order-confirmation', {
        state: {
          orderNumber: order.orderNumber,
          paymentMethod: payMethod,
        },
      });
    } catch (err) {
      console.error(
        'Place order failed:',
        err
      );

      showError(
        err,
        'Could not place your order — please try again'
      );

      setFormError(
        err?.message ||
          'Could not place your order'
      );
    } finally {
      setPlacing(false);
    }
  }

  /*
   * Continue / Place Order button.
   */
  function next() {
    /*
     * Address validation.
     */
    if (step === 0 && !addressValid()) {
      setFormError(
        'Please fill in name, phone, address, city, state and pincode.'
      );

      return;
    }

    /*
     * Payment validation.
     */
    if (step === 2 && !payMethod) {
      setFormError(
        'Please select a payment method.'
      );

      return;
    }

    setFormError('');

    /*
     * Last step = place order.
     */
    if (step === STEPS.length - 1) {
      placeOrder();

      return;
    }

    setStep((current) => current + 1);
  }

  /*
   * Back button.
   */
  function previous() {
    if (placing) return;

    setFormError('');

    setStep((current) =>
      Math.max(0, current - 1)
    );
  }

  return (
    <>
      <PageHeader
        crumbs={[
          {
            label: 'Cart',
            to: '/cart',
          },
          {
            label: 'Checkout',
          },
        ]}
        title="Checkout"
      />

      <div
        className="section"
        style={{ paddingTop: 20 }}
      >
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">

            {/* =====================================================
                MAIN COLUMN
            ====================================================== */}

            <div>

              {/* =================================================
                  STEPS
              ================================================== */}

              <div className="mb-6 flex items-center justify-between">
                {STEPS.map((item, index) => {
                  const Icon = item.icon;

                  const active =
                    index === step;

                  const done =
                    index < step;

                  return (
                    <div
                      key={item.label}
                      className="flex flex-1 items-center"
                    >
                      <div className="flex flex-col items-center gap-1.5">

                        <span
                          className={`
                            flex h-9 w-9
                            items-center justify-center
                            rounded-full
                            text-sm font-semibold
                            transition-all duration-300
                            ${
                              done
                                ? 'bg-gradient-to-br from-[#f8b4ca] to-[#ef6c9d] text-white'
                                : active
                                ? 'bg-gradient-to-br from-[#f58bb1] to-[#e22467] text-white shadow-[0_6px_16px_rgba(226,36,103,0.35)]'
                                : 'bg-gray-100 text-gray-400'
                            }
                          `}
                        >
                          {done ? (
                            <FiCheck size={16} />
                          ) : (
                            <Icon size={15} />
                          )}
                        </span>

                        <span
                          className={`
                            text-[11px] font-medium
                            ${
                              active
                                ? 'text-[#ef6c9d]'
                                : done
                                ? 'text-gray-600'
                                : 'text-gray-400'
                            }
                          `}
                        >
                          {item.label}
                        </span>
                      </div>

                      {index < STEPS.length - 1 && (
                        <div
                          className={`
                            mx-2 h-[2px]
                            flex-1 rounded
                            transition-colors duration-300
                            ${
                              done
                                ? 'bg-[#ef6c9d]'
                                : 'bg-gray-200'
                            }
                          `}
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              {/* =================================================
                  PANEL
              ================================================== */}

              <div className="rounded-2xl border border-black/5 bg-white p-6 shadow-[0_20px_50px_-30px_rgba(226,36,103,0.25)]">

                <AnimatePresence mode="wait">

                  <motion.div
                    key={step}
                    initial={{
                      opacity: 0,
                      x: 12,
                    }}
                    animate={{
                      opacity: 1,
                      x: 0,
                    }}
                    exit={{
                      opacity: 0,
                      x: -12,
                    }}
                    transition={{
                      duration: 0.25,
                    }}
                  >

                    {/* =================================================
                        STEP 0 — ADDRESS
                    ================================================== */}

                    {step === 0 && (
                      <div>

                        {!user && (
                          <div className="mb-5 flex gap-2 rounded-full bg-[#fff5f8] p-1">

                            <button
                              type="button"
                              className="flex-1 rounded-full bg-white py-2 text-sm font-semibold text-gray-900 shadow-sm"
                            >
                              Guest Checkout
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                navigate('/login', {
                                  state: {
                                    from: '/checkout',
                                  },
                                })
                              }
                              className="flex-1 rounded-full py-2 text-sm font-medium text-gray-500 transition-colors hover:text-[#ef6c9d]"
                            >
                              Sign In Instead
                            </button>

                          </div>
                        )}

                        {/* =================================================
                            SAVED ADDRESSES
                        ================================================== */}

                        {savedAddresses.length > 0 && (
                          <div className="mb-5">

                            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
                              Saved Address
                              {savedAddresses.length > 1
                                ? 'es'
                                : ''}
                            </h4>

                            <div className="flex flex-col gap-2">

                              {savedAddresses.map(
                                (saved) => {
                                  const id =
                                    saved.id ||
                                    saved._id ||
                                    'default';

                                  const isSelected =
                                    selectedSavedId ===
                                      id &&
                                    !showNewForm;

                                  return (
                                    <button
                                      key={id}
                                      type="button"
                                      onClick={() =>
                                        applySavedAddress(
                                          saved
                                        )
                                      }
                                      className={`
                                        flex items-start gap-3
                                        rounded-xl border p-3
                                        text-left
                                        transition-all
                                        ${
                                          isSelected
                                            ? 'border-[#ef6c9d] bg-[#fff5f8] shadow-[0_4px_14px_rgba(226,36,103,0.15)]'
                                            : 'border-gray-200 hover:border-[#f8b4ca]'
                                        }
                                      `}
                                    >

                                      <span
                                        className={`
                                          mt-0.5 flex h-8 w-8
                                          shrink-0 items-center
                                          justify-center rounded-full
                                          ${
                                            isSelected
                                              ? 'bg-gradient-to-br from-[#f8b4ca] to-[#ef6c9d] text-white'
                                              : 'bg-gray-100 text-gray-400'
                                          }
                                        `}
                                      >
                                        <FiMapPin
                                          size={14}
                                        />
                                      </span>

                                      <span className="flex-1">

                                        <span className="block text-sm font-semibold text-gray-900">
                                          {saved.fullName ||
                                            user?.name ||
                                            'Saved address'}
                                        </span>

                                        <span className="block text-xs text-gray-500">
                                          {saved.line1 ||
                                            saved.address1}
                                          , {saved.city}{' '}
                                          {saved.pincode ||
                                            saved.zip}
                                        </span>

                                      </span>

                                      {isSelected && (
                                        <FiCheck className="mt-1 shrink-0 text-[#ef6c9d]" />
                                      )}

                                    </button>
                                  );
                                }
                              )}

                              {/* NEW ADDRESS */}

                              <button
                                type="button"
                                onClick={() => {
                                  setShowNewForm(
                                    true
                                  );

                                  setSelectedSavedId(
                                    null
                                  );

                                  setAddress(
                                    emptyAddress
                                  );

                                  setFormError('');
                                }}
                                className={`
                                  flex items-center
                                  justify-between
                                  rounded-xl
                                  border border-dashed
                                  p-3 text-left text-sm
                                  font-medium
                                  transition-colors
                                  ${
                                    showNewForm
                                      ? 'border-[#ef6c9d] bg-[#fff5f8] text-[#ef6c9d]'
                                      : 'border-gray-200 text-gray-500 hover:border-[#f8b4ca] hover:text-[#ef6c9d]'
                                  }
                                `}
                              >
                                Use a new address

                                <FiChevronRight
                                  size={14}
                                />
                              </button>

                            </div>
                          </div>
                        )}

                        {/* =================================================
                            ADDRESS FORM
                        ================================================== */}

                        {showNewForm && (
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

                            <Field
                              placeholder="Full Name"
                              value={
                                address.fullName
                              }
                              onChange={(value) =>
                                updateField(
                                  'fullName',
                                  value
                                )
                              }
                            />

                            <Field
                              placeholder="Phone Number"
                              value={
                                address.phone
                              }
                              onChange={(value) =>
                                updateField(
                                  'phone',
                                  value
                                )
                              }
                            />

                            <Field
                              className="sm:col-span-2"
                              placeholder="Email Address"
                              value={
                                address.email
                              }
                              onChange={(value) =>
                                updateField(
                                  'email',
                                  value
                                )
                              }
                            />

                            <Field
                              className="sm:col-span-2"
                              placeholder="Address Line 1"
                              value={
                                address.line1
                              }
                              onChange={(value) =>
                                updateField(
                                  'line1',
                                  value
                                )
                              }
                            />

                            <Field
                              placeholder="City"
                              value={
                                address.city
                              }
                              onChange={(value) =>
                                updateField(
                                  'city',
                                  value
                                )
                              }
                            />

                            <Field
                              placeholder="State"
                              value={
                                address.state
                              }
                              onChange={(value) =>
                                updateField(
                                  'state',
                                  value
                                )
                              }
                            />

                            <Field
                              placeholder="ZIP / Postal Code"
                              value={
                                address.pincode
                              }
                              onChange={(value) =>
                                updateField(
                                  'pincode',
                                  value
                                )
                              }
                            />

                            <Field
                              placeholder="Country"
                              value={
                                address.country
                              }
                              onChange={(value) =>
                                updateField(
                                  'country',
                                  value
                                )
                              }
                            />

                          </div>
                        )}

                      </div>
                    )}

                    {/* =================================================
                        STEP 1 — SHIPPING
                    ================================================== */}

                    {step === 1 && (
                      <div className="flex flex-col gap-3">

                        <RadioCard
                          active={
                            shipMethod ===
                            'standard'
                          }
                          onClick={() =>
                            setShipMethod(
                              'standard'
                            )
                          }
                          title="Standard Shipping"
                          sub={`3–6 business days · ${
                            getShippingCharge('standard') === 0
                              ? 'Free'
                              : checkoutMoney(getShippingCharge('standard'))
                          }`}
                          icon={FiTruck}
                        />

                        <RadioCard
                          active={
                            shipMethod ===
                            'express'
                          }
                          onClick={() =>
                            setShipMethod(
                              'express'
                            )
                          }
                          title="Express Shipping"
                          sub={`1–2 business days · ${checkoutMoney(
                            getShippingCharge('express')
                          )}`}
                          icon={FiPackage}
                        />

                      </div>
                    )}

                    {/* =================================================
                        STEP 2 — PAYMENT
                    ================================================== */}

                    {step === 2 && (
                      <div>

                        <div className="mb-4">
                          <h3 className="text-base font-bold text-gray-900">
                            Select Payment Method
                          </h3>

                          <p className="mt-1 text-xs text-gray-500">
                            Choose how you want to
                            pay for your order.
                          </p>
                        </div>

                        <div className="flex flex-col gap-3">

                          {paymentOptions.map(
                            (option) => (
                              <RadioCard
                                key={option.id}
                                active={payMethod === option.id}
                                onClick={() => setPayMethod(option.id)}
                                title={option.title}
                                sub={option.sub}
                                icon={option.icon}
                              />
                            )
                          )}

                        </div>

                        {payConfigError && (
                          <p className="mt-3 text-xs font-medium text-[#c81e5c]">{payConfigError}</p>
                        )}

                        {!payConfigError && payConfig && paymentOptions.length === 0 && (
                          <p className="mt-3 text-xs font-medium text-[#c81e5c]">
                            {payConfig.configurationMessage || 'No payment methods are available right now. Please contact us to place your order.'}
                          </p>
                        )}

                        {!payConfig && !payConfigError && (
                          <p className="mt-3 text-xs text-gray-400">Loading payment options…</p>
                        )}
                        {checkoutWhatsApp && (
                          <a className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#1f9d55] hover:underline" href={checkoutWhatsApp} target="_blank" rel="noopener noreferrer">
                            Need help? Contact us on WhatsApp
                          </a>
                        )}

                        {selectedOption && selectedOption.id !== 'cod' && (
                          <div className="mt-4 rounded-xl border border-[#f8b4ca] bg-[#fff5f8] p-4 text-sm">
                            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                              Payment Breakdown ({payConfig?.currency || 'USD'})
                            </h4>

                            <div className="flex justify-between py-1 text-gray-600">
                              <span>Order Amount</span>
                              <span className="font-medium text-gray-900">{moneyExact(breakdown.baseAmount, payConfig?.currency || 'USD')}</span>
                            </div>

                            {breakdown.feePercent > 0 && (
                              <div className="flex justify-between py-1 text-gray-600">
                                <span>PayPal Fee ({breakdown.feePercent}%)</span>
                                <span className="font-medium text-gray-900">{moneyExact(breakdown.feeAmount, payConfig?.currency || 'USD')}</span>
                              </div>
                            )}

                            <div className="mt-1 flex justify-between border-t border-[#f8b4ca]/60 pt-2 font-bold text-gray-900">
                              <span>Total Payable</span>
                              <span className="text-[#e22467]">{moneyExact(payable, payConfig?.currency || 'USD')}</span>
                            </div>

                            {selectedOption.link && (
                              <p className="mt-3 flex items-center gap-1.5 break-all text-xs text-gray-500">
                                <FiExternalLink size={12} className="shrink-0 text-[#ef6c9d]" />
                                {selectedOption.title} payment link:{' '}
                                <a href={selectedOption.link} target="_blank" rel="noopener noreferrer" className="font-medium text-[#ef6c9d] underline">
                                  {prettyLink(selectedOption.link)}
                                </a>
                              </p>
                            )}
                          </div>
                        )}

                        {selectedOption && selectedOption.id !== 'cod' && (
                          <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#fff5f8] px-3 py-3 text-xs text-gray-500">

                            <FiLock
                              className="mt-0.5 shrink-0 text-[#ef6c9d]"
                              size={14}
                            />

                            <span>
                              After you place the order you'll see the payment link and your exact
                              amount to pay. Your order stays{' '}
                              <strong>Pending</strong> until we verify your payment.
                            </span>

                          </div>
                        )}

                        {payMethod === 'cod' && (
                          <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#fff5f8] px-3 py-3 text-xs text-gray-500">

                            <FiPackage
                              className="mt-0.5 shrink-0 text-[#ef6c9d]"
                              size={14}
                            />

                            <span>
                              Pay in cash when your
                              order is delivered.
                            </span>

                          </div>
                        )}

                      </div>
                    )}

                    {/* =================================================
                        STEP 3 — REVIEW
                    ================================================== */}

                    {step === 3 && (
                      <div className="divide-y divide-gray-100 text-sm">

                        {cart.map((item) => (
                          <div
                            className="flex justify-between gap-4 py-2.5 text-gray-600"
                            key={item.id}
                          >
                            <span>
                              {item.name} ×{' '}
                              {item.qty}
                            </span>

                            <span className="shrink-0 font-medium text-gray-900">
                              {checkoutMoney(
                                item.price *
                                  item.qty
                              )}
                            </span>
                          </div>
                        ))}

                        {cartBulkDiscount > 0 && (
                          <div className="flex justify-between py-2.5 text-[#ef6c9d]">
                            <span>Bulk Discount</span>
                            <span>−{checkoutMoney(cartBulkDiscount)}</span>
                          </div>
                        )}

                        {appliedCoupon && (
                          <div className="flex justify-between py-2.5 text-[#ef6c9d]">

                            <span>
                              Coupon (
                              {
                                appliedCoupon.code
                              }
                              )
                            </span>

                            <span>
                              −
                              {checkoutMoney(
                                discountAmount
                              )}
                            </span>

                          </div>
                        )}

                        <div className="flex justify-between py-2.5 text-gray-600">

                          <span>
                            Shipping (
                            {shipMethod}
                            )
                          </span>

                          <span className="font-medium text-gray-900">
                            {shippingCost ===
                            0
                              ? 'Free'
                              : checkoutMoney(
                                  shippingCost
                                )}
                          </span>

                        </div>

                        {taxAmount > 0 && (
                          <div className="flex justify-between py-2.5 text-gray-600">
                            <span>{settings.taxLabel || 'Tax'} ({settings.taxRate}%)</span>
                            <span className="font-medium text-gray-900">{checkoutMoney(taxAmount)}</span>
                          </div>
                        )}

                        <div className="flex justify-between py-2.5 text-gray-600">

                          <span>
                            Payment Method
                          </span>

                          <span className="font-medium text-gray-900">
                            {
                              selectedOption?.title ||
                                payMethod
                            }
                          </span>

                        </div>

                        <div className="flex justify-between gap-4 py-2.5 text-gray-600">

                          <span>
                            Deliver To
                          </span>

                          <span className="text-right font-medium text-gray-900">
                            {address.fullName},{' '}
                            {address.city}{' '}
                            {address.pincode}
                          </span>

                        </div>

                        {breakdown.feeAmount > 0 && (
                          <>
                            <div className="flex justify-between py-2.5 text-gray-600">
                              <span>Order Amount</span>
                              <span className="font-medium text-gray-900">{moneyExact(breakdown.baseAmount)}</span>
                            </div>
                            <div className="flex justify-between py-2.5 text-gray-600">
                              <span>PayPal Fee ({breakdown.feePercent}%)</span>
                              <span className="font-medium text-gray-900">{moneyExact(breakdown.feeAmount)}</span>
                            </div>
                          </>
                        )}

                        {/* FINAL TOTAL */}

                        <div className="flex justify-between pt-4 text-base">

                          <span className="font-bold text-gray-900">
                            Total
                          </span>

                          <span className="font-bold text-[#e22467]">
                            {moneyExact(payable)}
                          </span>

                        </div>

                      </div>
                    )}

                  </motion.div>

                </AnimatePresence>

                {/* =================================================
                    ERROR
                ================================================== */}

                {formError && (
                  <p className="mt-4 rounded-lg bg-[#fff0f4] px-3 py-2 text-xs font-medium text-[#c81e5c]">
                    {formError}
                  </p>
                )}

                {/* =================================================
                    NAVIGATION BUTTONS
                ================================================== */}

                <div className="mt-6 flex justify-end gap-3">

                  {step > 0 && (
                    <button
                      type="button"
                      onClick={previous}
                      disabled={placing}
                      className="rounded-full border border-gray-200 px-6 py-2.5 text-sm font-semibold text-gray-600 transition-colors hover:border-[#ef6c9d] hover:text-[#ef6c9d] disabled:opacity-50"
                    >
                      Back
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={next}
                    disabled={
                      placing ||
                      cart.length === 0 ||
                      (step === STEPS.length - 1 && !selectedOption)
                    }
                    className="rounded-full bg-gradient-to-r from-[#f58bb1] to-[#e22467] px-7 py-2.5 text-sm font-semibold text-white shadow-[0_10px_25px_rgba(226,36,103,0.3)] transition-transform hover:scale-105 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
                  >
                    {placing
                      ? 'Processing…'
                      : step ===
                        STEPS.length - 1
                      ? payMethod === 'cod'
                        ? 'Place Order'
                        : 'Place Order & Get Payment Link'
                      : 'Continue'}
                  </button>

                </div>

              </div>
            </div>

            {/* =====================================================
                ORDER SUMMARY
            ====================================================== */}

            <aside className="h-fit rounded-2xl border border-black/5 bg-white p-4 shadow-[0_16px_40px_-28px_rgba(226,36,103,0.3)]">

              <h3 className="mb-3 text-sm font-bold text-gray-900">
                Order Summary
              </h3>

              <div className="max-h-48 space-y-2 overflow-y-auto pr-1 text-xs">

                {cart.map((item) => (
                  <div
                    className="flex items-center gap-2.5"
                    key={item.id}
                  >

                    <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-[#fff5f8]">

                      {item.image ? (
                        <img
                          src={resolveImageUrl(
                            item.image
                          )}
                          alt={item.name}
                          className="h-full w-full object-cover"
                          loading="lazy"
                          decoding="async"
                          onError={(event) => {
                            event.currentTarget.style.display =
                              'none';
                          }}
                        />
                      ) : null}

                    </div>

                    <span className="flex-1 truncate text-gray-500">
                      {item.name} × {item.qty}
                    </span>

                    <span className="shrink-0 font-medium text-gray-800">
                      {checkoutMoney(
                        item.price *
                          item.qty
                      )}
                    </span>

                  </div>
                ))}

              </div>

              <div className="mt-3 space-y-1.5 border-t border-black/5 pt-3 text-xs">

                <div className="flex justify-between text-gray-500">

                  <span>
                    Subtotal
                  </span>

                  <span>
                    {checkoutMoney(cartSubtotal)}
                  </span>

                </div>

                {cartBulkDiscount > 0 && (
                  <div className="flex justify-between text-[#ef6c9d]">
                    <span>Bulk Discount</span>
                    <span>−{checkoutMoney(cartBulkDiscount)}</span>
                  </div>
                )}

                {appliedCoupon && (
                  <div className="flex justify-between text-[#ef6c9d]">

                    <span>
                      Coupon (
                      {appliedCoupon.code}
                      )
                    </span>

                    <span>
                      −
                      {checkoutMoney(
                        discountAmount
                      )}
                    </span>

                  </div>
                )}

                <div className="flex justify-between text-gray-500">

                  <span>
                    Shipping
                  </span>

                  <span>
                    {shippingCost === 0
                      ? 'Free'
                      : checkoutMoney(
                          shippingCost
                        )}
                  </span>

                </div>

                {taxAmount > 0 && (
                  <div className="flex justify-between text-gray-500">
                    <span>{settings.taxLabel || 'Tax'}</span>
                    <span>{checkoutMoney(taxAmount)}</span>
                  </div>
                )}

              </div>

              {breakdown.feeAmount > 0 && (
                <div className="mt-3 space-y-1.5 border-t border-black/5 pt-3 text-xs">
                  <div className="flex justify-between text-gray-500">
                    <span>Order Amount</span>
                    <span>{moneyExact(breakdown.baseAmount, payConfig?.currency || 'USD')}</span>
                  </div>
                  <div className="flex justify-between text-gray-500">
                    <span>PayPal Fee ({breakdown.feePercent}%)</span>
                    <span>{moneyExact(breakdown.feeAmount, payConfig?.currency || 'USD')}</span>
                  </div>
                </div>
              )}

              <div className="mt-3 flex items-center justify-between border-t border-black/5 pt-3">

                <span className="text-sm font-bold text-gray-900">
                  {breakdown.feeAmount > 0 ? 'Total Payable' : 'Total'}
                </span>

                <span className="text-base font-bold text-gray-900">
                  {moneyExact(payable, payConfig?.currency || 'USD')}
                </span>

              </div>

            </aside>

          </div>
        </div>
      </div>
    </>
  );
}

/*
 * ============================================================
 * FIELD COMPONENT
 * ============================================================
 */

function Field({
  placeholder,
  value,
  onChange,
  className = '',
}) {
  return (
    <input
      type="text"
      placeholder={placeholder}
      value={value}
      onChange={(event) =>
        onChange(event.target.value)
      }
      className={`
        rounded-xl
        border border-gray-200
        bg-[#fff8fa]
        px-4 py-2.5
        text-sm text-gray-800
        placeholder:text-gray-400
        transition-colors
        focus:border-[#ef6c9d]
        focus:bg-white
        focus:outline-none
        ${className}
      `}
    />
  );
}

/*
 * ============================================================
 * RADIO CARD COMPONENT
 * ============================================================
 */

function RadioCard({
  active,
  onClick,
  title,
  sub,
  icon: Icon,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`
        flex w-full
        items-center gap-3
        rounded-xl
        border p-3.5
        text-left
        transition-all
        ${
          active
            ? 'border-[#ef6c9d] bg-[#fff5f8] shadow-[0_4px_14px_rgba(226,36,103,0.15)]'
            : 'border-gray-200 hover:border-[#f8b4ca]'
        }
      `}
    >

      {/* ICON */}

      <span
        className={`
          flex h-9 w-9
          shrink-0
          items-center
          justify-center
          rounded-full
          ${
            active
              ? 'bg-gradient-to-br from-[#f8b4ca] to-[#ef6c9d] text-white'
              : 'bg-gray-100 text-gray-400'
          }
        `}
      >
        <Icon size={15} />
      </span>

      {/* CONTENT */}

      <span className="flex-1">

        <span className="block text-sm font-semibold text-gray-900">
          {title}
        </span>

        <span className="block text-xs text-gray-500">
          {sub}
        </span>

      </span>

      {/* CHECK */}

      {active && (
        <FiCheck
          className="shrink-0 text-[#ef6c9d]"
          size={18}
        />
      )}

    </button>
  );
}