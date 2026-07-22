// ========== Discover page: 发现行程 + 景点种草 双 Tab ==========
import { escapeHtml, toast } from '../ui.js';
import { CURATED_TRIPS, NOTES, notesByCategory } from '../data.js';
import { saveTrip, uid, getMemory, updateMemory } from '../store.js';
import { navigate } from '../router.js';

export function renderDiscover(el, { query }) {
  const tab = query.tab || 'trips';
  el.innerHTML = `
  <div class="mx-auto max-w-6xl">
    <div class="mb-5">
      <h1 class="text-2xl md:text-3xl font-bold">发现</h1>
      <p class="mt-1 text-sm text-ink-500">${tab === 'trips'
        ? '他人验证并体验过的完整行程 · 一键复用为你自己的行程'
        : '真人景点/餐厅/酒店/体验种草 · 收藏进你的偏好，AI 会据此推荐'}</p>
    </div>

    <div class="mb-5 inline-flex rounded-xl border border-ink-200 bg-white p-1 text-sm">
      <button data-tab="trips" class="px-4 py-2 rounded-lg font-medium ${tab === 'trips' ? 'bg-ink-900 text-white' : 'text-ink-600'}">🗺 发现行程</button>
      <button data-tab="notes" class="px-4 py-2 rounded-lg font-medium ${tab === 'notes' ? 'bg-ink-900 text-white' : 'text-ink-600'}">🌱 景点种草</button>
    </div>

    <div id="discover-body"></div>
  </div>
  `;

  el.querySelectorAll('[data-tab]').forEach(b => {
    b.addEventListener('click', () => { location.hash = `#/discover?tab=${b.dataset.tab}`; });
  });

  if (tab === 'trips') renderTripsTab(el.querySelector('#discover-body'));
  else renderNotesTab(el.querySelector('#discover-body'));
}

// ---------- 发现行程 Tab ----------
function renderTripsTab(body) {
  body.innerHTML = `
    <div class="mb-4 flex flex-wrap gap-1.5">
      ${['全部', '自然', '美食', '历史', '人文', '骑行', '亲子', '慢节奏'].map((t, i) => `<button class="chip trip-filter ${i === 0 ? 'active' : ''}" data-f="${t}">${t}</button>`).join('')}
    </div>
    <div id="trips-grid" class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      ${CURATED_TRIPS.map(curatedCard).join('')}
    </div>
  `;

  body.querySelectorAll('.trip-filter').forEach(chip => {
    chip.addEventListener('click', () => {
      body.querySelectorAll('.trip-filter').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      const f = chip.dataset.f;
      body.querySelectorAll('[data-trip-card]').forEach(card => {
        const tags = card.dataset.tags.split(',');
        card.style.display = (f === '全部' || tags.includes(f)) ? '' : 'none';
      });
    });
  });

  body.querySelectorAll('[data-use-trip]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const ct = CURATED_TRIPS.find(t => t.id === btn.dataset.useTrip);
      cloneCuratedTrip(ct);
    });
  });
}

function curatedCard(t) {
  return `<div data-trip-card data-tags="${t.tags.join(',')}" class="card overflow-hidden group">
    <div class="relative h-36" style="background: linear-gradient(135deg, ${t.cover}, ${shift(t.cover, 45)});">
      <div class="absolute inset-0 opacity-20" style="background-image: radial-gradient(circle at 20% 30%, white 0.5px, transparent 1px), radial-gradient(circle at 80% 60%, white 0.5px, transparent 1px); background-size: 30px 30px;"></div>
      ${t.verified ? '<div class="absolute top-3 left-3 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-medium text-green-700">✓ 已验证行程</div>' : ''}
      <div class="absolute bottom-3 left-4 right-4 text-white">
        <div class="text-xs opacity-90">${t.dest} · ${t.days}天 · ${t.companions}</div>
        <div class="mt-1 text-base font-bold leading-tight">${escapeHtml(t.title)}</div>
      </div>
    </div>
    <div class="p-4">
      <div class="flex items-center gap-3 text-xs text-ink-400">
        <span>👤 ${escapeHtml(t.author)}</span>
        <span>❤️ ${t.likes.toLocaleString()}</span>
        <span>⭐ ${t.collects.toLocaleString()}</span>
      </div>
      <div class="mt-2 text-sm text-ink-600 line-clamp-2 h-10">${escapeHtml(t.excerpt)}</div>
      <div class="mt-2 flex flex-wrap gap-1">
        ${t.highlights.slice(0, 3).map(h => `<span class="chip !py-0.5">${escapeHtml(h)}</span>`).join('')}
      </div>
      <div class="mt-4 flex gap-2">
        <button data-use-trip="${t.id}" class="btn-primary flex-1 !py-2 !text-xs">📥 复用为我的行程</button>
      </div>
    </div>
  </div>`;
}

function cloneCuratedTrip(ct) {
  const today = new Date();
  const days_plan = ct.days_plan.map((d, i) => {
    const date = new Date(today); date.setDate(date.getDate() + i);
    return { day: d.day, date: date.toISOString().slice(0, 10), theme: d.theme, items: d.items.map(x => ({ ...x, source: `来自「${ct.title}」` })) };
  });
  const trip = {
    id: uid('trip'),
    title: ct.title,
    destination: ct.dest,
    days: ct.days,
    companions: 2,
    budget_range: '适中',
    status: 'draft',
    itinerary: {
      title: ct.title, destination: ct.dest, days: ct.days,
      budget_per_person: ct.budget,
      summary: ct.excerpt,
      todo_list: [{ content: '订机票', done: false }, { content: '订酒店', done: false }],
      budget_breakdown: {
        transport: Math.round(ct.budget * 0.35), accommodation: Math.round(ct.budget * 0.3),
        food: Math.round(ct.budget * 0.2), tickets: Math.round(ct.budget * 0.1), other: Math.round(ct.budget * 0.05),
      },
      days_plan,
    },
    todo_list: [{ content: '订机票', done: false }, { content: '订酒店', done: false }],
    source_notes: `复用自发现行程：${ct.title} (作者 ${ct.author})`,
    created_at: new Date().toISOString(),
  };
  saveTrip(trip);
  toast('已复用到我的行程！');
  setTimeout(() => navigate(`/trips/${trip.id}`), 400);
}

// ---------- 景点种草 Tab ----------
function renderNotesTab(body) {
  const cats = [
    { k: 'all', label: '全部' }, { k: 'spot', label: '🏞 景点' },
    { k: 'food', label: '🍜 餐厅' }, { k: 'hotel', label: '🏨 酒店' }, { k: 'experience', label: '🎯 体验' },
  ];
  body.innerHTML = `
    <div class="mb-4 flex flex-wrap gap-1.5">
      ${cats.map((c, i) => `<button class="chip note-filter ${i === 0 ? 'active' : ''}" data-cat="${c.k}">${c.label}</button>`).join('')}
    </div>
    <div id="notes-grid" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"></div>
  `;

  const grid = body.querySelector('#notes-grid');
  const paint = (cat) => {
    grid.innerHTML = notesByCategory(cat).map(noteCard).join('');
    grid.querySelectorAll('[data-collect]').forEach(btn => {
      btn.addEventListener('click', () => collectNote(btn.dataset.collect, btn));
    });
  };
  paint('all');

  body.querySelectorAll('.note-filter').forEach(chip => {
    chip.addEventListener('click', () => {
      body.querySelectorAll('.note-filter').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      paint(chip.dataset.cat);
    });
  });
}

const CAT_LABEL = { spot: '景点', food: '餐厅', hotel: '酒店', experience: '体验' };

function noteCard(n) {
  const mem = getMemory();
  const collected = (mem.collected_notes || []).includes(n.id);
  return `<div class="card overflow-hidden">
    <div class="relative h-28" style="background: linear-gradient(135deg, ${n.cover}, ${shift(n.cover, 45)});">
      <div class="absolute top-2 left-2 rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-medium text-ink-700">${CAT_LABEL[n.category]} · ${n.dest}</div>
    </div>
    <div class="p-4">
      <div class="font-semibold leading-snug line-clamp-2">${escapeHtml(n.title)}</div>
      <div class="mt-1.5 text-xs text-ink-600 line-clamp-3 leading-relaxed">${escapeHtml(n.body)}</div>
      <div class="mt-2 flex items-center gap-2 text-[11px] text-ink-400">
        <span>👤 ${escapeHtml(n.author)}</span><span>❤️ ${n.likes.toLocaleString()}</span>
      </div>
      <div class="mt-2 flex flex-wrap gap-1">${n.tags.map(t => `<span class="chip !py-0.5">#${escapeHtml(t)}</span>`).join('')}</div>
      <button data-collect="${n.id}" class="mt-3 w-full ${collected ? 'btn-ghost' : 'btn-primary'} !py-2 !text-xs">${collected ? '✓ 已收藏' : '⭐ 收藏进偏好'}</button>
    </div>
  </div>`;
}

function collectNote(noteId, btn) {
  const note = NOTES.find(n => n.id === noteId);
  const mem = getMemory();
  const collected = mem.collected_notes || [];
  if (collected.includes(noteId)) {
    // 取消收藏
    updateMemory({ collected_notes: collected.filter(id => id !== noteId) });
    btn.className = 'mt-3 w-full btn-primary !py-2 !text-xs';
    btn.textContent = '⭐ 收藏进偏好';
    toast('已取消收藏');
    return;
  }
  collected.push(noteId);
  // 同时把种草点写入长期 memory 的 learned（作为兴趣信号）
  const learned = mem.learned || [];
  const sig = `对「${note.dest}·${note.title.slice(0, 12)}」感兴趣`;
  if (!learned.find(l => l.content === sig)) {
    learned.push({ content: sig, confidence: 'high', evidence: ['收藏种草笔记'], ts: Date.now() });
  }
  updateMemory({ collected_notes: collected, learned });
  btn.className = 'mt-3 w-full btn-ghost !py-2 !text-xs';
  btn.textContent = '✓ 已收藏';
  toast('已收藏，AI 会据此推荐');
}

function shift(hex, amt) {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 0xff) - amt));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) - amt));
  const b = Math.max(0, Math.min(255, (num & 0xff) - amt));
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}
