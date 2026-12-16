import { Link, useLocation } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { FiExternalLink } from 'react-icons/fi';

import { useStore } from '../context/StoreContext';
import { paymentsApi } from '../lib/resources';
import { moneyExact } from '../lib/format';
import { prettyLink } from '../lib/payment';

const LINK_METHODS = ['paypal', 'hold_llc'];

export default function OrderConfirmation() {
  const location = useLocation();
  const { user } = useStore();
  const orderNumber = location.state?.orderNumber || '';

  const [info, setInfo] = useState(null);
  const [infoError, setInfoError] = useState('');
  const [email, setEmail] = useState(user?.email || '');
  const [reference, setReference] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const confetti = useMemo(() => Array.from({ length: 26 }).map((_, i) => ({
    id: i, left: Math.random() * 100, delay: Math.random() * 0.6, dur: 1.8 + Math.random() * 1.4,
    color: i % 2 === 0 ? 'var(--gold)' : 'var(--champagne)',
  })), []);

  // Authoritative link + amounts come from the saved order, not from router state.
  useEffect(() => {
    if (!orderNumber || !LINK_METHODS.includes(location.state?.paymentMethod)) return undefined;
    let cancelled = false;
    paymentsApi
      .orderInfo(orderNumber)
      .then((res) => !cancelled && setInfo(res.data))
      .catch(() => !cancelled && setInfoError('We could not load your payment details. Please contact us with your Order ID.'));
    return () => { cancelled = true; };
  }, [orderNumber, location.state?.paymentMethod]);

  useEffect(() => {
    if (user?.email) setEmail((current) => current || user.email);
  }, [user]);

  async function submitReference(event) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setFormError('');
    try {
      const res = await paymentsApi.submitReference(orderNumber, { email, reference });
      setInfo((current) => ({ ...current, status: res.data.status, reference }));
    } catch (err) {
      setFormError(err?.message || 'Could not submit your payment reference. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (!orderNumber) {
    return (
      <div className="oc-wrap">
        <div className="container oc-inner">
          <h1>No recent order found</h1>
          <p>If you just placed an order, you can find it under your account.</p>
          <div className="oc-actions">
            <Link to="/account" className="btn btn-gold">My Orders</Link>
            <Link to="/shop" className="btn btn-outline on-light">Continue Shopping</Link>
          </div>
        </div>
      </div>
    );
  }

  const showPayment = info && LINK_METHODS.includes(info.method);
  const verifying = info?.status === 'awaiting_verification';
  const paid = info?.status === 'paid';
  const card = { marginTop: '1.25rem', padding: '1.25rem 1.5rem', textAlign: 'left', border: '1px solid rgba(201,162,39,0.35)' };
  const row = { display: 'flex', justifyContent: 'space-between', padding: '0.25rem 0' };

  return (
    <div className="oc-wrap">
      <div className="oc-confetti">
        {confetti.map((c) => (
          <span key={c.id} style={{ left: `${c.left}%`, animationDelay: `${c.delay}s`, animationDuration: `${c.dur}s`, background: c.color }} />
        ))}
      </div>
      <div className="container oc-inner">
        <div className="oc-check">✓</div>
        <h1>Order Placed</h1>
        <p>Thank you — your order has been received and our Delhi factory is preparing it for dispatch.</p>
        <div className="oc-id card">
          <span className="eyebrow">Order ID</span>
          <strong>{orderNumber}</strong>
        </div>

        {infoError && <p style={{ marginTop: '1rem' }}>{infoError}</p>}

        {showPayment && (
          <div className="card" style={card}>
            <span className="eyebrow">Complete Your Payment — {info.methodLabel}</span>

            <div style={{ margin: '0.75rem 0' }}>
              <div style={row}><span>Order Amount</span><strong>{moneyExact(info.baseAmount, info.currency)}</strong></div>
              {info.feeAmount > 0 && (
                <div style={row}><span>PayPal Fee ({info.feePercent}%)</span><strong>{moneyExact(info.feeAmount, info.currency)}</strong></div>
              )}
              <div style={{ ...row, borderTop: '1px solid rgba(0,0,0,0.1)', marginTop: '0.35rem', paddingTop: '0.5rem', fontSize: '1.05rem' }}>
                <span>Total Payable ({info.currency})</span><strong>{moneyExact(info.payableAmount, info.currency)}</strong>
              </div>
            </div>

            {paid ? (
              <p><strong>Payment confirmed.</strong> Thank you!</p>
            ) : (
              <>
                <p style={{ marginBottom: '0.75rem' }}>
                  Your payment is <strong>{verifying ? 'awaiting verification' : 'pending'}</strong>.
                  {' '}Pay exactly <strong>{moneyExact(info.payableAmount, info.currency)}</strong> using the link below, and
                  mention Order ID <strong>{orderNumber}</strong> in the payment note if possible.
                </p>
                <a
                  href={info.payUrl || info.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-gold"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                >
                  Pay {moneyExact(info.payableAmount, info.currency)} via {info.methodLabel} <FiExternalLink size={14} />
                </a>
                <p style={{ marginTop: '0.6rem', fontSize: '0.8rem', opacity: 0.75, wordBreak: 'break-all' }}>
                  Payment link: {prettyLink(info.link)}
                </p>

                {verifying ? (
                  <p style={{ marginTop: '1rem', fontSize: '0.9rem' }}>
                    We have received your payment reference{info.reference ? ` (${info.reference})` : ''}. Our team will
                    verify it and update your order. This is not an automatic confirmation.
                  </p>
                ) : (
                  <form onSubmit={submitReference} style={{ marginTop: '1.25rem' }}>
                    <p style={{ fontSize: '0.85rem', marginBottom: '0.5rem' }}>
                      Already paid? Send us your transaction ID so we can verify it faster.
                    </p>
                    <div style={{ display: 'grid', gap: '0.5rem' }}>
                      <input
                        type="email"
                        required
                        placeholder="Email used for this order"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        style={{ padding: '0.65rem 0.8rem', borderRadius: 10, border: '1px solid #ddd' }}
                      />
                      <input
                        type="text"
                        required
                        minLength={3}
                        maxLength={120}
                        placeholder="Payment reference / transaction ID"
                        value={reference}
                        onChange={(e) => setReference(e.target.value)}
                        style={{ padding: '0.65rem 0.8rem', borderRadius: 10, border: '1px solid #ddd' }}
                      />
                      {formError && <p style={{ color: '#c81e5c', fontSize: '0.8rem' }}>{formError}</p>}
                      <button type="submit" className="btn btn-outline on-light" disabled={submitting}>
                        {submitting ? 'Submitting…' : 'I have completed the payment'}
                      </button>
                    </div>
                  </form>
                )}
              </>
            )}
          </div>
        )}

        <div className="oc-actions">
          <Link to="/account" className="btn btn-gold">Track Your Order</Link>
          <Link to="/shop" className="btn btn-outline on-light">Continue Shopping</Link>
        </div>
      </div>
    </div>
  );
}