import { useState } from 'react';
import { FaWhatsapp } from 'react-icons/fa';
import PageHeader from '../components/PageHeader';
import Reveal from '../components/Reveal';
import { useStore } from '../context/StoreContext';
import { useSiteContent } from '../hooks/useStoreData';
import { contactApi } from '../lib/resources';
import { createWhatsAppLink, getWhatsAppDestination } from '../lib/whatsapp';

const EMPTY_FORM = { name: '', email: '', phone: '', subject: '', message: '' };

export default function Contact() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const { showError } = useStore();
  const { siteContent } = useSiteContent();
  const footer = siteContent?.footer || {};
  const phone = footer.phones?.[0] || '';
  const email = footer.email || '';
  const whatsapp = createWhatsAppLink(getWhatsAppDestination(siteContent, 'contact'), 'Hello, I would like to contact B.I.R Hair Factory India.');

  const setField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  async function onSubmit(event) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await contactApi.submit(form);
      setSent(true);
      setForm(EMPTY_FORM);
    } catch (error) {
      showError(error, 'Could not send your message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <PageHeader crumbs={[{ label: 'Contact' }]} title="Contact B.I.R Hair Factory India" lede="Send our team a message and we will get back to you." />
      <Reveal as="section" className="section">
        <div className="container grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="card flex flex-col gap-5 p-7">
            <div>
              <span className="eyebrow">Get in touch</span>
              <h2 className="section-title mt-2">We’re here to help</h2>
            </div>
            {email && <p><strong>Email</strong><br /><a className="footer-contact-link" href={`mailto:${email}`}>{email}</a></p>}
            {phone && <p><strong>Phone</strong><br /><a className="footer-contact-link" href={`tel:${phone.replace(/[^\d+]/g, '')}`}>{phone}</a></p>}
            {footer.address && <p><strong>Factory address</strong><br />{footer.address}</p>}
            {whatsapp && (
              <a className="btn btn-outline on-light btn-sm w-fit" href={whatsapp} target="_blank" rel="noopener noreferrer">
                <FaWhatsapp /> Message us on WhatsApp
              </a>
            )}
          </div>

          {sent ? (
            <div className="card p-7" role="status">
              <h2 className="section-title">Thank you for reaching out</h2>
              <p>Your message has been received.</p>
              <button type="button" className="btn btn-outline on-light btn-sm mt-4" onClick={() => setSent(false)}>Send another message</button>
            </div>
          ) : (
            <form className="contact-form card flex flex-col gap-4 p-7" onSubmit={onSubmit}>
              <h2 className="section-title">Send us a message</h2>
              <input aria-label="Name" autoComplete="name" placeholder="Name" required value={form.name} onChange={setField('name')} />
              <input aria-label="Email" autoComplete="email" type="email" placeholder="Email" required value={form.email} onChange={setField('email')} />
              <input aria-label="Phone" autoComplete="tel" type="tel" placeholder="Phone (optional)" value={form.phone} onChange={setField('phone')} />
              <input aria-label="Subject" placeholder="Subject (optional)" value={form.subject} onChange={setField('subject')} />
              <textarea aria-label="Message" rows="6" placeholder="How can we help?" required value={form.message} onChange={setField('message')} />
              <button type="submit" className="btn btn-gold" disabled={submitting}>{submitting ? 'Sending…' : 'Send Message'}</button>
            </form>
          )}
        </div>
      </Reveal>
    </>
  );
}
