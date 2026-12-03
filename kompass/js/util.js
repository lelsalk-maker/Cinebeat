// Kleine Helfer: Datum (lokal, 'YYYY-MM-DD'), Geld, Escaping.

export const pad = n => String(n).padStart(2, '0');

export function iso(d) {
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

export function parseIso(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d, 12); // Mittag: keine Sommerzeit-Fallen
}

export const today = () => iso(new Date());

export const daysInMonth = (y, m) => new Date(y, m + 1, 0).getDate(); // m: 0–11

export function addDays(s, n) {
  const d = parseIso(s);
  d.setDate(d.getDate() + n);
  return iso(d);
}

export function diffDays(a, b) { // b − a in Tagen
  return Math.round((parseIso(b) - parseIso(a)) / 86400000);
}

export function monthsBetween(a, b) { // ungefähre Monate von a bis b (≥ 0)
  return Math.max(0, diffDays(a, b) / 30.44);
}

const eur0 = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, minimumFractionDigits: 0 });
const eur2 = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 2, minimumFractionDigits: 2 });
const num0 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });

export function eur(v, exact = false) {
  if (!isFinite(v)) v = 0;
  if (!exact) v = Math.round(v);
  const s = (exact ? eur2 : eur0).format(v);
  return s.replace('-', '−');
}
export const num = v => num0.format(Math.round(v || 0));
export const pct = v => num0.format(Math.round((v || 0) * 100)) + ' %';

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const sum = (arr, f = x => x) => arr.reduce((s, x) => s + (+f(x) || 0), 0);
export const round5 = v => Math.round(v / 5) * 5;
export const round10 = v => Math.round(v / 10) * 10;

// "12,50" / "12.5" / "1.234,5" → Zahl
export function parseAmount(s) {
  if (typeof s === 'number') return s;
  s = String(s || '').trim().replace(/\s|€/g, '');
  if (!s) return 0;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  const v = parseFloat(s);
  return isFinite(v) ? Math.round(v * 100) / 100 : 0;
}

const MONTHS = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const MONTHS_L = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const WD = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
export const monthShort = m => MONTHS[m];
export const monthLong = m => MONTHS_L[m];
export const weekday = i => WD[i];

export function dateLabel(s, ref = today()) {
  const d = diffDays(s, ref);
  if (d === 0) return 'Heute';
  if (d === 1) return 'Gestern';
  const x = parseIso(s);
  if (d > 1 && d < 7) return WD[x.getDay()];
  return x.getDate() + '. ' + MONTHS[x.getMonth()] + (x.getFullYear() !== parseIso(ref).getFullYear() ? ' ' + x.getFullYear() : '');
}
export function dateShort(s) {
  const x = parseIso(s);
  return x.getDate() + '. ' + MONTHS[x.getMonth()];
}
