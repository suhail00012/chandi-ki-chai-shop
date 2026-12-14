import type { CartLine, ContactMessage, ShopDetails, ShopOrder } from './types';

export const formatINR = (value: number): string => `₹${Math.round(value).toLocaleString('en-IN')}`;

export const uid = (prefix: string): string =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export const todayName = (): string =>
  new Intl.DateTimeFormat('en-IN', { weekday: 'long' }).format(new Date());

export const formatDateTime = (iso: string): string => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const digitsOnly = (value: string): string => value.replace(/\D/g, '');

/** WhatsApp needs a country code. A bare 10-digit Indian number becomes 91XXXXXXXXXX. */
export const whatsappNumber = (shop: ShopDetails): string => {
  const raw = digitsOnly(shop.whatsapp || shop.phone);
  if (raw.length === 10) return `91${raw}`;
  return raw;
};

export const phoneHref = (value: string): string => {
  const digits = value.replace(/[^\d+]/g, '');
  return `tel:${digits}`;
};

export const whatsappHref = (shop: ShopDetails, text: string): string =>
  `https://wa.me/${whatsappNumber(shop)}?text=${encodeURIComponent(text)}`;

export const instagramHref = (value: string): string => {
  if (!value) return '';
  if (/^https?:\/\//i.test(value)) return value;
  return `https://instagram.com/${value.replace(/^@/, '').replace(/\s+/g, '')}`;
};

/** Only allow links we can safely place in href/src. */
export const safeHref = (value: string): string => {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (/^(https?:|tel:|mailto:)/i.test(trimmed)) return trimmed;
  if (/^#/.test(trimmed)) return trimmed;
  return '';
};

export const safeImageSrc = (value: string): string => {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (/^(https?:\/\/|data:image\/|assets\/)/i.test(trimmed)) return trimmed;
  return '';
};

export const isImageDataUrl = (value: string): boolean =>
  /^data:image\/(png|jpe?g|webp);base64,/i.test(value);

/**
 * Reads an uploaded image into a compressed data URL so it can live in
 * localStorage without blowing the storage quota.
 */
export const compressImage = (file: File, maxSize = 1100, quality = 0.78): Promise<string> =>
  new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Sirf image file chunein.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Image padhi nahi ja saki.'));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('Image kharab lag rahi hai.'));
      image.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
        const width = Math.max(1, Math.round(image.width * scale));
        const height = Math.max(1, Math.round(image.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');
        if (!context) {
          reject(new Error('Image resize nahi hui.'));
          return;
        }
        context.drawImage(image, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });

const minutesFrom = (hour: number, minute: number, meridiem?: string): number => {
  let h = hour % 24;
  const m = Number.isFinite(minute) ? minute : 0;
  const suffix = meridiem?.toLowerCase();
  if (suffix === 'pm' && h < 12) h += 12;
  if (suffix === 'am' && h === 12) h = 0;
  return h * 60 + m;
};

/** Returns true / false when the hours can be parsed, otherwise null. */
export const isOpenNow = (hours: { day: string; value: string }[]): boolean | null => {
  const today = todayName();
  const entry = hours.find((row) => row.day === today) ?? hours[0];
  if (!entry) return null;
  const value = entry.value.trim().toLowerCase();
  if (!value) return null;
  if (value.includes('24')) return true;
  if (value.includes('closed') || value.includes('band')) return false;

  const matches = value.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/gi);
  if (!matches || matches.length < 2) return null;
  const parse = (token: string): number | null => {
    const match = token.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i);
    if (!match) return null;
    return minutesFrom(Number(match[1]), Number(match[2] ?? 0), match[3]);
  };
  const start = parse(matches[0]);
  const end = parse(matches[1]);
  if (start === null || end === null) return null;

  const now = new Date();
  const current = now.getHours() * 60 + now.getMinutes();
  if (end === start) return true;
  if (end > start) return current >= start && current < end;
  return current >= start || current < end;
};

export const openLabel = (hours: { day: string; value: string }[]): string => {
  const state = isOpenNow(hours);
  if (state === true) return 'Abhi khula hai';
  if (state === false) return 'Abhi band hai';
  return 'Timing dekhein';
};

export const orderLinesTotal = (lines: CartLine[]): number =>
  lines.reduce((sum, line) => sum + line.price * line.qty, 0);

export const buildOrderText = (
  shop: ShopDetails,
  lines: CartLine[],
  customer: string,
  phone: string,
  note: string,
): string => {
  const total = orderLinesTotal(lines);
  const rows = lines.map(
    (line) => `• ${line.name} × ${line.qty} — ${formatINR(line.price * line.qty)}`,
  );
  return [
    `NEW ORDER · ${shop.name}`,
    '',
    ...rows,
    '',
    `TOTAL: ${formatINR(total)}`,
    `Naam: ${customer || '—'}`,
    `Phone: ${phone || '—'}`,
    ...(note ? [`Note: ${note}`] : []),
    '',
    `Address: ${shop.address}`,
    'Order confirm kar dijiye. Dhanyavaad! ☕',
  ].join('\n');
};

export const buildContactText = (shop: ShopDetails, message: ContactMessage): string =>
  [
    `MESSAGE · ${shop.name}`,
    '',
    `Naam: ${message.name}`,
    ...(message.phone ? [`Phone: ${message.phone}`] : []),
    '',
    message.message,
  ].join('\n');

export const buildOrderWhatsApp = (shop: ShopDetails, order: ShopOrder): string =>
  [
    `ORDER · ${shop.name}`,
    `Order ID: ${order.id}`,
    `Naam: ${order.customer}`,
    ...(order.phone ? [`Phone: ${order.phone}`] : []),
    '',
    ...order.items.map((line) => `• ${line.name} × ${line.qty} — ${formatINR(line.price * line.qty)}`),
    '',
    `TOTAL: ${formatINR(order.total)}`,
    ...(order.note ? [`Note: ${order.note}`] : []),
  ].join('\n');
