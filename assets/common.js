// Shared helpers: load the run's numbers, format them, fill [data-k] slots.
const NX = {
  data: null,
  async load() {
    if (this.data) return this.data;
    const r = await fetch('assets/data/site.json', { cache: 'no-store' });
    this.data = await r.json();
    return this.data;
  },
  get(path) { return path.split('.').reduce((o, k) => (o == null ? o : o[k]), this.data); },
  n(x) { return Number(x).toLocaleString('en-GB'); },
  gbp(pence) { const v = pence / 100; return (v < 0 ? '−' : '') + '£' + Math.abs(v).toLocaleString('en-GB', { maximumFractionDigits: 0 }); },
  esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); },
  fill(root = document) {
    root.querySelectorAll('[data-k]').forEach(el => {
      const v = this.get(el.dataset.k);
      if (v != null) el.textContent = typeof v === 'number' ? this.n(v) : v;
    });
  },
};
document.addEventListener('DOMContentLoaded', () => {
  const here = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.site-header nav a').forEach(a => { if (a.getAttribute('href') === here) a.setAttribute('aria-current', 'page'); });
});
