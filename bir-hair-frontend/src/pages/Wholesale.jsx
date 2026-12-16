import { useState } from 'react';
import PageHeader from '../components/PageHeader';
import Reveal from '../components/Reveal';
import { wholesaleApi } from '../lib/resources';
import { useStore } from '../context/StoreContext';
import { useSiteContent } from '../hooks/useStoreData';
import { createWhatsAppLink, getWhatsAppDestination } from '../lib/whatsapp';

const emptyForm = { businessName: '', contactName: '', email: '', phone: '', country: '', estimatedMOQ: '', requirement: '' };


export default function Wholesale() {
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const { showError } = useStore();
  const { siteContent } = useSiteContent();
  const wholesale = siteContent?.wholesalePage || {};
  const moqItems = wholesale.moqItems?.length ? wholesale.moqItems : [
    { product: 'Raw Bundles', moq: '20 Bundles', leadTime: '2 Days' },
    { product: 'Frontal & Closure', moq: '5–6 Pieces', leadTime: '7 Days' },
    { product: 'Wigs', moq: '5 Pieces', leadTime: '7–10 Days' },
  ];
  const whatsapp = createWhatsAppLink(
    getWhatsAppDestination(siteContent, 'wholesale'),
    'Hello, I am interested in wholesale ordering.',
  );

  function field(key) {
    return { value: form[key], onChange: (e) => setForm((f) => ({ ...f, [key]: e.target.value })) };
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (submitting) return; // duplicate-submission guard
    setSubmitting(true);
    try {
      await wholesaleApi.submit({ ...form, enquiryType: 'wholesale' });
      setSent(true);
      setForm(emptyForm);
    } catch (err) {
      showError(err, 'Could not submit your enquiry — please try again');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Wholesale' }]}
        title={wholesale.heading || 'Start Your Own Business'}
        lede={wholesale.description || 'Begin with just 20 to 30 bundles. We support women entrepreneurs in building their own brands.'}
      />
      <Reveal as="section" className="section">
        <div className="container wholesale-layout">
          <div>
            <div className="wholesale-benefits">
              <div className="wholesale-benefit">
                <div className="wholesale-benefit-icon" aria-hidden="true">01</div>
                <div><h4>{wholesale.heading || 'Start Your Own Business'}</h4><p>{wholesale.description || 'Begin with just 20 to 30 bundles. We support women entrepreneurs in building their own brands.'}</p></div>
              </div>
              <div className="wholesale-benefit">
                <div className="wholesale-benefit-icon" aria-hidden="true">02</div>
                <div><h4>{wholesale.shippingHeading || 'Worldwide Shipping & Support'}</h4><p>{wholesale.shippingDescription || 'Dedicated assistance with product selection, orders and international shipping.'}</p></div>
              </div>
            </div>

            {whatsapp && (
              <a className="btn btn-outline on-light btn-sm mt-4" href={whatsapp} target="_blank" rel="noopener noreferrer">
                Enquire on WhatsApp
              </a>
            )}

            <h3 style={{ marginBottom: 6, marginTop: 28 }}>Minimum Order Quantities</h3>
            <div className="table-scroll">
              <table className="moq-table">
                <thead><tr><th>Product</th><th>MOQ</th><th>Lead Time</th></tr></thead>
                <tbody>
                  {moqItems.map((item, index) => (
                    <tr key={`${item.product}-${index}`}><td>{item.product}</td><td>{item.moq}</td><td>{item.leadTime}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {sent ? (
            <div className="card" style={{ padding: 30 }}>
              <h3 style={{ marginBottom: 8 }}>Thank you!</h3>
              <p>
                Your wholesale enquiry has been received.
              </p>
              <button className="btn btn-outline on-light btn-sm" style={{ marginTop: 16 }} onClick={() => setSent(false)}>Submit Another Enquiry</button>
            </div>
          ) : (
            <form className="contact-form card" style={{ padding: 30 }} onSubmit={onSubmit}>
              <h3 style={{ marginBottom: 6 }}>Wholesale Enquiry Form</h3>
              <p style={{ fontSize: '0.85rem', color: 'rgba(74,44,42,0.55)', marginBottom: 10 }}>
                Tell us about your business and the products you need.
              </p>
              <input placeholder="Company Name" required {...field('businessName')} />
              <input placeholder="Contact Person" required {...field('contactName')} />
              <input type="email" placeholder="Business Email" required {...field('email')} />
              <input placeholder="Phone Number" required {...field('phone')} />
              <input placeholder="City / Country" {...field('country')} />
              <input
                placeholder="Bulk quantity (bundles / pieces)"
                {...field('estimatedMOQ')}
              />
              <textarea
                rows="4"
                placeholder="Tell us what you're looking for…"
                {...field('requirement')}
              />
              <button type="submit" className="btn btn-gold" style={{ marginTop: 4 }} disabled={submitting}>
                {submitting ? 'Submitting…' : 'Submit Enquiry'}
              </button>
            </form>
          )}
        </div>
      </Reveal>
    </>
  );
}