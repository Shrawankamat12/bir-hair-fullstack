import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FaWhatsapp } from 'react-icons/fa';
import PageHeader from '../components/PageHeader';
import Reveal from '../components/Reveal';
import { useSiteContent } from '../hooks/useStoreData';
import { createWhatsAppLink, getWhatsAppDestination } from '../lib/whatsapp';

const DEFAULT_PROCESS = [
  { title: 'You receive an order.', description: "You collect your customer's order and shipping details." },
  { title: 'You send us the details.', description: 'You share the product and branding instructions with us.' },
  { title: 'We prepare the order.', description: 'We use B.I.R Hair and your agreed branding materials.' },
  { title: 'We ship the order.', description: 'We dispatch the finished order directly to your customer.' },
];

const DEFAULT_BRANDING = [
  {
    title: 'Option 1 – You provide your branding materials',
    description: 'You provide your branding materials and accurate order and shipping details. B.I.R Hair Factory India prepares the order using the supplied materials.',
  },
  {
    title: 'Option 2 – We arrange your branding materials',
    description: 'B.I.R Hair Factory India arranges branding materials based on your specifications. Applicable branding and material costs will be communicated clearly.',
  },
];

const DEFAULT_NOTES = [
  'The client must provide accurate customer and shipping information.',
  'Branding and customization follow the specifications agreed with the client.',
  'Shipping and customs must comply with carrier and destination-country requirements.',
];

const DEFAULT_WORLDWIDE_SHIPPING = 'Courier charges are separate and depend on the destination, parcel weight and shipping service selected.';
const DEFAULT_PRODUCT_PREPARATION = 'B.I.R Hair Factory India supplies the hair and prepares each order using the agreed branding materials. Clients do not need to send hair stock.';

export default function Dropshipping() {
  const [shareStatus, setShareStatus] = useState('');
  const { siteContent } = useSiteContent();
  const content = siteContent?.dropshippingPage || {};
  const serviceFeeUsd = Number(content.serviceFeeUsd ?? 5);
  const shippingAfterOrders = Number(content.shippingAfterOrders ?? 10);
  const shippingRateUsd = Number(content.shippingRateUsd ?? 40);
  const shippingWeightKg = Number(content.shippingWeightKg ?? 0.5);
  const contactLink = createWhatsAppLink(
    getWhatsAppDestination(siteContent, 'dropshipping'),
    'Hello, I would like to know more about the Global Dropshipping service.',
  );
  const process = content.fulfilmentProcess?.length ? content.fulfilmentProcess : DEFAULT_PROCESS;
  const benefits = content.businessBenefits || [];
  const branding = content.brandingOptions?.length ? content.brandingOptions : DEFAULT_BRANDING;
  const importantNotes = content.importantNotes?.length ? content.importantNotes : DEFAULT_NOTES;
  const worldwideShipping = content.worldwideShipping || DEFAULT_WORLDWIDE_SHIPPING;
  const productPreparation = content.productPreparation || DEFAULT_PRODUCT_PREPARATION;
  const shareMessage = [
    'Global Dropshipping — B.I.R Hair Factory India',
    content.introduction || 'Sell under your own brand while B.I.R Hair Factory India supplies hair, prepares orders and handles fulfilment.',
    `Service fee: USD $${serviceFeeUsd.toFixed(2)} per order. Shipping and customs are separate and depend on destination, parcel weight and shipping service.`,
    `After ${shippingAfterOrders} dropshipping orders in a month, shipping for subsequent orders is USD $${shippingRateUsd.toFixed(2)} per ${shippingWeightKg} kg.`,
  ].join('\n');

  async function sharePage() {
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Global Dropshipping — B.I.R Hair Factory India',
          text: shareMessage,
          url: window.location.href,
        });
        setShareStatus('Page shared.');
        return;
      }

      if (!navigator.clipboard?.writeText) {
        setShareStatus('Sharing is unavailable in this browser. Use the WhatsApp group-sharing link instead.');
        return;
      }

      await navigator.clipboard.writeText(window.location.href);
      setShareStatus('Page link copied.');
    } catch (error) {
      if (error?.name !== 'AbortError') setShareStatus('Could not share the page. Please try again.');
    }
  }

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Global Dropshipping' }]}
        title={content.heading || 'Global Dropshipping'}
        lede={content.introduction || 'B.I.R Hair Factory India offers a dropshipping solution for hair businesses that want to sell under their own brand while the factory handles hair supply, preparation and order fulfilment.'}
      />
      <Reveal as="section" className="section">
        <div className="container">
          <div className="grid gap-6 md:grid-cols-2">
            {process.map((step, index) => (
              <article className="card p-6" key={`${step.title}-${index}`}>
                <span className="eyebrow">Step {index + 1}</span>
                <h2 className="mt-2 text-xl font-semibold">{step.title}</h2>
                <p className="mt-2">{step.description}</p>
              </article>
            ))}
          </div>

          <div className="mt-10 grid gap-8 lg:grid-cols-2">
            <section className="card p-6">
              <h2 className="section-title">Shipping &amp; Fees</h2>
              <p className="mt-3">{worldwideShipping}</p>
              <div className="mt-4 rounded-xl border border-gold/30 bg-gold/10 p-4">
                <span className="eyebrow">Dropshipping service fee</span>
                <p className="mt-1 text-2xl font-semibold">USD ${serviceFeeUsd.toFixed(2)} / order</p>
                <p className="mt-1 text-sm">{content.feeExplanation || 'This is the service fee, not the shipping charge.'}</p>
              </div>
              <ul className="mt-4 list-disc space-y-2 pl-5">
                {Number.isFinite(shippingAfterOrders) && Number.isFinite(shippingRateUsd) && Number.isFinite(shippingWeightKg) && (
                  <li>After {shippingAfterOrders} dropshipping orders in a month, shipping for subsequent orders is USD ${shippingRateUsd.toFixed(2)} per {shippingWeightKg} kg.</li>
                )}
              </ul>
              <h3 className="mt-6 font-semibold">Product preparation &amp; dispatch</h3>
              <p className="mt-2">{productPreparation}</p>
            </section>

            <section className="card p-6">
              <h2 className="section-title">Branding Options</h2>
              <div className="mt-4 space-y-4">
                {branding.map((option, index) => (
                  <div key={`${option.title}-${index}`}>
                    <h3 className="font-semibold">{option.title}</h3>
                    <p className="mt-1">{option.description}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {importantNotes.length > 0 && (
            <section className="mt-10">
              <div className="section-head"><span className="eyebrow">Before getting started</span><h2 className="section-title">Important Notes</h2></div>
              <ul className="card list-disc space-y-2 p-6 pl-11">
                {importantNotes.map((note, index) => <li key={`${note}-${index}`}>{note}</li>)}
              </ul>
            </section>
          )}

          {benefits.length > 0 && (
            <section className="mt-10">
              <div className="section-head"><span className="eyebrow">For your business</span><h2 className="section-title">Dropshipping Benefits</h2></div>
              <div className="grid gap-4 md:grid-cols-3">
                {benefits.map((benefit, index) => (
                  <article className="card p-5" key={`${benefit.title}-${index}`}>
                    <h3 className="font-semibold">{benefit.title}</h3>
                    <p className="mt-2">{benefit.description}</p>
                  </article>
                ))}
              </div>
            </section>
          )}

          <div className="mt-10 flex flex-wrap gap-3">
            {contactLink && <a className="btn btn-gold" href={contactLink} target="_blank" rel="noopener noreferrer"><FaWhatsapp /> Ask about dropshipping</a>}
            <a className="btn btn-outline on-light" href={createWhatsAppShareLink(shareMessage, window.location.href)} target="_blank" rel="noopener noreferrer">Share with a WhatsApp contact or group</a>
            <button type="button" className="btn btn-outline on-light" onClick={sharePage}>Share page</button>
            <Link className="btn btn-outline on-light" to="/wholesale">Explore Wholesale</Link>
          </div>
          {shareStatus && <p className="mt-3 text-sm" role="status">{shareStatus}</p>}
        </div>
      </Reveal>
    </>
  );
}
