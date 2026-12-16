export function createWhatsAppLink(destination, message = '') {
  const value = String(destination || '').trim();
  if (!value) return '';

  let number = '';
  if (/^https:\/\//i.test(value)) {
    try {
      const url = new URL(value);
      const host = url.hostname.toLowerCase();
      if (host === 'wa.me') {
        number = url.pathname.replace(/\D/g, '');
      } else if (host === 'api.whatsapp.com' || host === 'www.api.whatsapp.com') {
        number = String(url.searchParams.get('phone') || '').replace(/\D/g, '');
      } else {
        return '';
      }
    } catch {
      return '';
    }
  } else {
    if (!value.startsWith('+')) return '';
    number = value.replace(/\D/g, '');
  }

  if (number.length < 7 || number.length > 15) return '';
  const params = new URLSearchParams();
  if (message) params.set('text', message);
  const query = params.toString();
  return `https://wa.me/${number}${query ? `?${query}` : ''}`;
}

export function createWhatsAppShareLink(message, url = '') {
  const text = [message, url].filter(Boolean).join('\n');
  const params = new URLSearchParams({ text });
  return `https://wa.me/?${params.toString()}`;
}

export function getWhatsAppDestination(siteContent, section) {
  const numbers = siteContent?.whatsappNumbers || {};
  return numbers[section] || numbers.default || '';
}
