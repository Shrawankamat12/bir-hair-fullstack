import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { FaWhatsapp } from 'react-icons/fa';
import { useSiteContent } from '../hooks/useStoreData';
import { createWhatsAppLink, getWhatsAppDestination } from '../lib/whatsapp';

function getPageSection(pathname, additionalBusinessPage) {
  if (pathname.startsWith('/product/')) return 'product';
  if (pathname.startsWith('/account/orders/')) return 'order';
  if (pathname === '/checkout') return 'checkout';
  if (pathname === '/wholesale') return 'wholesale';
  if (pathname === '/dropshipping' || pathname === '/export') return 'dropshipping';
  if (pathname === '/about') return 'about';
  if (pathname === '/contact') return 'contact';
  if (pathname === '/factory') return 'factory';
  if (pathname.startsWith('/journal')) return 'journal';
  if (pathname === '/faq') return 'faq';
  if (pathname === '/') return 'home';
  const slug = String(additionalBusinessPage?.routeSlug || '').trim().toLowerCase();
  if (additionalBusinessPage?.enabled && pathname === `/${slug}`) return 'additionalBusiness';
  return 'default';
}

export default function WhatsAppQuickContact() {
  const { siteContent } = useSiteContent();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('Hello, I have a question about B.I.R Hair Factory India.');
  const section = getPageSection(pathname, siteContent?.additionalBusinessPage);
  const destination = getWhatsAppDestination(siteContent, section);
  const href = createWhatsAppLink(destination, message);

  if (!href) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[120]">
      {open && (
        <div className="mb-3 w-[min(320px,calc(100vw-2.5rem))] rounded-2xl border border-black/10 bg-white p-4 shadow-xl">
          <div className="mb-3 flex items-center justify-between">
            <strong className="text-sm text-gray-900">Quick WhatsApp enquiry</strong>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close WhatsApp message" className="text-gray-500">×</button>
          </div>
          <textarea
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            rows={3}
            className="w-full rounded-lg border border-gray-200 p-2 text-sm text-gray-800"
            aria-label="WhatsApp message"
          />
          <a
            href={createWhatsAppLink(destination, message)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 flex items-center justify-center gap-2 rounded-full bg-[#1f9d55] px-4 py-2.5 text-sm font-semibold text-white"
          >
            <FaWhatsapp /> Continue in WhatsApp
          </a>
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label="Open WhatsApp quick enquiry"
        className="flex h-14 w-14 items-center justify-center rounded-full bg-[#1f9d55] text-2xl text-white shadow-lg"
      >
        <FaWhatsapp />
      </button>
    </div>
  );
}
