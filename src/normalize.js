export function normalizeTarget(raw, allowLocal = false) {
  let s = (raw || '').trim();
  if (!s) throw Object.assign(new Error('Please enter a website address.'), { key: 'empty' });
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
  let u;
  try { u = new URL(s); } catch { throw Object.assign(new Error('That does not look like a website address.'), { key: 'bad' }); }
  if (!['http:', 'https:'].includes(u.protocol)) throw Object.assign(new Error('Only http and https addresses work.'), { key: 'proto' });
  const h = u.hostname.toLowerCase();
  const isPrivate =
    h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal') ||
    /^(127\.|10\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h) ||
    h.startsWith('[') || !h.includes('.');
  if (isPrivate && !allowLocal) throw Object.assign(new Error('That address is not a public website.'), { key: 'private' });
  u.hash = '';
  return u;
}
