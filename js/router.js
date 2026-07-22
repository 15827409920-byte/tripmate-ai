// ========== Hash-based Router ==========
const routes = new Map();

export function registerRoute(pattern, handler) {
  // pattern like "/trips/:id"
  routes.set(pattern, handler);
}

function matchRoute(path) {
  for (const [pattern, handler] of routes.entries()) {
    const patParts = pattern.split('/').filter(Boolean);
    const pathParts = path.split('/').filter(Boolean);
    if (patParts.length !== pathParts.length) continue;
    const params = {};
    let ok = true;
    for (let i = 0; i < patParts.length; i++) {
      if (patParts[i].startsWith(':')) {
        params[patParts[i].slice(1)] = decodeURIComponent(pathParts[i]);
      } else if (patParts[i] !== pathParts[i]) {
        ok = false; break;
      }
    }
    if (ok) return { handler, params };
  }
  return null;
}

export function currentPath() {
  const h = location.hash || '#/';
  return h.replace(/^#/, '');
}

export function navigate(path) {
  if (currentPath() === path) {
    render(); // force refresh
  } else {
    location.hash = path;
  }
}

export function render() {
  const path = currentPath();
  const [pure, queryStr] = path.split('?');
  const query = Object.fromEntries(new URLSearchParams(queryStr || ''));
  const m = matchRoute(pure) || matchRoute('/');
  const outlet = document.getElementById('route');
  outlet.classList.remove('route-enter');
  // update nav highlight
  document.querySelectorAll('[data-nav]').forEach(el => {
    const target = el.getAttribute('data-nav');
    if (target === '/' && pure === '/') el.classList.add('active');
    else if (target !== '/' && pure.startsWith(target)) el.classList.add('active');
    else el.classList.remove('active');
  });
  // scroll top
  window.scrollTo({ top: 0, behavior: 'instant' });
  // clear
  outlet.innerHTML = '';
  if (m && m.handler) {
    m.handler(outlet, { params: m.params || {}, query });
  } else {
    outlet.innerHTML = `<div class="card p-8 text-center text-ink-500">页面不存在<br><a href="#/" class="mt-4 inline-block btn-primary">回首页</a></div>`;
  }
  requestAnimationFrame(() => outlet.classList.add('route-enter'));
}

export function initRouter() {
  window.addEventListener('hashchange', render);
  // delegate nav clicks
  document.body.addEventListener('click', e => {
    const nav = e.target.closest('[data-nav]');
    if (nav) {
      e.preventDefault();
      const target = nav.getAttribute('data-nav');
      navigate(target);
      // close mobile menu
      document.getElementById('mobile-menu')?.classList.add('hidden');
    }
  });
  render();
}
