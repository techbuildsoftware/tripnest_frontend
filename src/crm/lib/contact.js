/** WhatsApp needs a country code. Ten digits starting 6-9 are read as Indian mobiles, 0-prefixed as Thai. */
export function waNumber(value) {
  const raw = String(value || '').trim();
  let digits = raw.replace(/\D/g, '');
  if (!raw.startsWith('+')) {
    if (digits.startsWith('00')) digits = digits.slice(2);
    else if (/^[6-9]\d{9}$/.test(digits)) digits = `91${digits}`;
    else if (/^0\d{8,9}$/.test(digits)) digits = `66${digits.slice(1)}`;
  }
  return digits.length >= 8 ? digits : '';
}

export const waUrl = (phone, text = '') => (waNumber(phone) ? `https://wa.me/${waNumber(phone)}${text ? `?text=${encodeURIComponent(text)}` : ''}` : '');
export const telUrl = (phone) => (phone ? `tel:${String(phone).replace(/[^\d+]/g, '')}` : '');
