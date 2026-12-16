import { Link, useParams } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import Reveal from '../components/Reveal';
import NotFound from './NotFound';
import { useSiteContent } from '../hooks/useStoreData';
import { createWhatsAppLink, createWhatsAppShareLink, getWhatsAppDestination } from '../lib/whatsapp';

export default function AdditionalBusinessPage() {
  const { slug } = useParams();
  const { siteContent } = useSiteContent();
  const page = siteContent?.additionalBusinessPage || {};
  const normalizedSlug = String(page.routeSlug || '').trim().toLowerCase();
  const isConfigured = page.enabled
    && Boolean(page.title?.trim())
    && Boolean(page.introduction?.trim() || page.sections?.length)
    && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalizedSlug)
    && normalizedSlug === String(slug || '').toLowerCase();

  if (!isConfigured) return <NotFound />;

  const whatsapp = createWhatsAppLink(
    getWhatsAppDestination(siteContent, 'additionalBusiness'),
    `Hello, I would like to know more about ${page.title}.`,
  );

  return (
    <>
      <PageHeader crumbs={[{ label: page.title }]} title={page.title} lede={page.introduction} />
      <Reveal as="section" className="section">
        <div className="container">
          <div className="grid gap-5 md:grid-cols-2">
            {(page.sections || []).map((section, index) => (
              <article className="card p-6" key={`${section.title}-${index}`}>
                <h2 className="text-xl font-semibold">{section.title}</h2>
                <p className="mt-3 whitespace-pre-line">{section.description}</p>
              </article>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            {whatsapp && <a className="btn btn-gold" href={whatsapp} target="_blank" rel="noopener noreferrer">Contact us on WhatsApp</a>}
            <a className="btn btn-outline on-light" href={createWhatsAppShareLink(page.title, window.location.href)} target="_blank" rel="noopener noreferrer">Share on WhatsApp</a>
            <Link className="btn btn-outline on-light" to="/contact">Contact</Link>
          </div>
        </div>
      </Reveal>
    </>
  );
}
