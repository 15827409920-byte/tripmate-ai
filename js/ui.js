// ========== UI utilities ==========

export function toast(msg, opts = {}) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add('hidden'), opts.duration || 2400);
}

export function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Minimal markdown renderer (safe subset)
export function md(text) {
  if (!text) return '';
  let s = escapeHtml(text);
  // code
  s = s.replace(/```([\s\S]*?)```/g, (_, c) => `<pre class="rounded-lg bg-ink-900 text-ink-100 p-3 text-xs overflow-x-auto my-2">${c}</pre>`);
  s = s.replace(/`([^`]+)`/g, '<code class="rounded bg-ink-100 px-1 py-0.5 text-xs">$1</code>');
  // headings
  s = s.replace(/^### (.*)$/gm, '<h3 class="mt-3 mb-1 text-base font-semibold">$1</h3>');
  s = s.replace(/^## (.*)$/gm, '<h2 class="mt-3 mb-1 text-lg font-semibold">$1</h2>');
  s = s.replace(/^# (.*)$/gm, '<h1 class="mt-3 mb-1 text-xl font-bold">$1</h1>');
  // bold / italic
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong class="font-semibold">$1</strong>');
  s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  // lists
  s = s.replace(/^\s*[-•]\s+(.+)$/gm, '<li>$1</li>');
  s = s.replace(/(<li>[\s\S]+?<\/li>)/g, '<ul class="list-disc pl-5 space-y-0.5 my-1">$1</ul>');
  s = s.replace(/<\/ul>\s*<ul[^>]*>/g, '');
  // numbered
  s = s.replace(/^\s*(\d+)\.\s+(.+)$/gm, '<li class="ol-item">$2</li>');
  s = s.replace(/(<li class="ol-item">[\s\S]+?<\/li>)/g, '<ol class="list-decimal pl-5 space-y-0.5 my-1">$1</ol>');
  s = s.replace(/<\/ol>\s*<ol[^>]*>/g, '');
  // paragraphs / line breaks
  s = s.split(/\n\n+/).map(p => {
    if (/^\s*<(h\d|ul|ol|pre|blockquote)/.test(p)) return p;
    return `<p class="my-1.5 leading-relaxed">${p.replace(/\n/g, '<br>')}</p>`;
  }).join('');
  return s;
}

export function fmtCurrency(n) {
  if (n == null || isNaN(n)) return '—';
  return '¥' + Number(n).toLocaleString('zh-CN');
}

export function fmtDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d)) return iso;
  const weeks = ['日','一','二','三','四','五','六'];
  return `${d.getMonth()+1}月${d.getDate()}日 周${weeks[d.getDay()]}`;
}

export function daysBetween(a, b) {
  const d1 = new Date(a), d2 = new Date(b);
  return Math.max(1, Math.round((d2 - d1) / (1000 * 60 * 60 * 24)) + 1);
}

export function debounce(fn, wait = 300) {
  let t; return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), wait); };
}

// Show/hide settings modal
export function openSettingsModal() {
  document.getElementById('settings-modal').classList.remove('hidden');
  document.getElementById('settings-modal').classList.add('flex');
}
export function closeSettingsModal() {
  document.getElementById('settings-modal').classList.remove('flex');
  document.getElementById('settings-modal').classList.add('hidden');
}
