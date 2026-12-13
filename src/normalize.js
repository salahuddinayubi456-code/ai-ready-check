export function normalizeTarget(raw, allowLocal = false) {
  let s = (raw || '').trim();
  if (!s) throw new Error('Please enter a website address.');
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
  let u;
  try { u = new URL(s); } catch { throw new Error('That does not look like a website address.'); }
  if (!['http:', 'https:'].includes(u.protocol)) throw new Error('Only http and https addresses work.');
  const h = u.hostname.toLowerCase();
  const isPrivate =
    h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal') ||
    /^(127\.|10\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h) ||
    h.startsWith('[') || !h.includes('.');
  if (isPrivate && !allowLocal) throw new Error('That address is not a public website.');
  u.hash = '';
  return u;
}
