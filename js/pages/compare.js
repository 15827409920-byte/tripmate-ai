// ========== Compare (flights / hotels) ==========
import { searchFlights, searchHotels } from '../ai.js';
import { getConfig } from '../store.js';
import { fmtCurrency, escapeHtml, toast } from '../ui.js';

export function renderCompare(el, { query }) {
  const type = query.type || 'flight';
  const cfg = getConfig();
  el.innerHTML = `
  <div class="mx-auto max-w-5xl">
    <div class="mb-5">
      <h1 class="text-2xl md:text-3xl font-bold">多平台比价</h1>
      <p class="mt-1 text-sm text-ink-500">机票优先走本地抓取后端拉<b>携程真实航班</b>；后端不可用时回退 AI 估算。</p>
    </div>

    <div id="backend-status" class="mb-4"></div>

    <div class="mb-4 inline-flex rounded-lg border border-ink-200 bg-white p-0.5 text-sm">
      <button data-type="flight" class="tab-btn px-4 py-1.5 rounded-md ${type === 'flight' ? 'bg-ink-900 text-white' : ''}">✈️ 机票</button>
      <button data-type="hotel" class="tab-btn px-4 py-1.5 rounded-md ${type === 'hotel' ? 'bg-ink-900 text-white' : ''}">🏨 酒店</button>
    </div>

    <div id="compare-form" class="card p-5">
      ${type === 'flight' ? flightForm(query) : hotelForm(query)}
    </div>

    <div id="compare-result" class="mt-4"></div>
  </div>
  `;

  el.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      location.hash = `#/compare?type=${btn.dataset.type}`;
    });
  });

  if (type === 'flight') checkBackend(el);
  bindCompareForm(el, type);
}

async function checkBackend(el) {
  const box = el.querySelector('#backend-status');
  const cfg = getConfig();
  if (!cfg.scraperUrl) {
    box.innerHTML = statusBar('gray', '未配置抓取后端 · 将使用 AI 估算数据');
    return;
  }
  box.innerHTML = statusBar('gray', '检测抓取后端…');
  try {
    const ctrl = new AbortController();
    setTimeout(() => ctrl.abort(), 4000);
    const res = await fetch(`${cfg.scraperUrl.replace(/\/+$/, '')}/api/health`, { signal: ctrl.signal });
    const d = await res.json();
    if (d.ok) {
      box.innerHTML = statusBar('green', `✅ 抓取后端在线（${escapeHtml(d.chrome || 'Chrome')}）· 机票将返回携程真实数据`);
    } else {
      box.innerHTML = statusBar('amber', `⚠️ 后端已连但 Chrome 未就绪：${escapeHtml(d.message || '')}`);
    }
  } catch (e) {
    box.innerHTML = statusBar('gray', '抓取后端离线 · 将使用 AI 估算（启动方法见页面下方说明）');
  }
}

function statusBar(color, text) {
  const map = { green: 'bg-green-50 text-green-700 border-green-200', amber: 'bg-amber-50 text-amber-700 border-amber-200', gray: 'bg-ink-50 text-ink-500 border-ink-200' };
  return `<div class="rounded-lg border px-3 py-2 text-xs ${map[color]}">${text}</div>`;
}

function flightForm(q) {
  return `
    <div class="grid gap-3 md:grid-cols-2">
      <div>
        <label class="mb-1 block text-xs text-ink-500">出发</label>
        <input id="f-origin" class="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm" placeholder="北京" value="北京" />
      </div>
      <div>
        <label class="mb-1 block text-xs text-ink-500">到达</label>
        <input id="f-dest" class="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm" placeholder="上海" value="${escapeHtml(q.dest || '上海')}" />
      </div>
      <div>
        <label class="mb-1 block text-xs text-ink-500">出发日期</label>
        <input id="f-date" type="date" class="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm" value="${nextWeekend()}" />
      </div>
      <div>
        <label class="mb-1 block text-xs text-ink-500">返程日期（选填=往返）</label>
        <input id="f-return" type="date" class="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm" />
      </div>
    </div>
    <div class="mt-4 flex items-center justify-between">
      <div class="text-xs text-ink-400">真实抓取约需 40–90 秒（两遍舱位查询），请耐心</div>
      <button id="btn-search" class="btn-primary">🔍 搜索比价</button>
    </div>
  `;
}

function hotelForm(q) {
  return `
    <div class="grid gap-3 md:grid-cols-2">
      <div>
        <label class="mb-1 block text-xs text-ink-500">目的地</label>
        <input id="h-dest" class="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm" value="${escapeHtml(q.dest || '杭州')}" />
      </div>
      <div>
        <label class="mb-1 block text-xs text-ink-500">预算</label>
        <select id="h-budget" class="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm">
          <option>不限</option><option>300以内</option><option>300-600</option><option>600-1200</option><option>1200以上</option>
        </select>
      </div>
      <div>
        <label class="mb-1 block text-xs text-ink-500">入住</label>
        <input id="h-checkin" type="date" class="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm" value="${nextWeekend()}" />
      </div>
      <div>
        <label class="mb-1 block text-xs text-ink-500">退房</label>
        <input id="h-checkout" type="date" class="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm" value="${nextWeekend(2)}" />
      </div>
    </div>
    <div class="mt-4 flex items-center justify-between">
      <div class="text-xs text-ink-400">酒店暂用 AI 估算（可后续接入抓取）</div>
      <button id="btn-search" class="btn-primary">🔍 搜索比价</button>
    </div>
  `;
}

function nextWeekend(offset = 0) {
  const d = new Date();
  const day = d.getDay();
  const add = ((6 - day + 7) % 7) + offset;
  d.setDate(d.getDate() + add);
  return d.toISOString().slice(0, 10);
}

function bindCompareForm(el, type) {
  el.querySelector('#btn-search').addEventListener('click', async () => {
    const box = el.querySelector('#compare-result');
    box.innerHTML = loadingBlock(type === 'flight');
    try {
      if (type === 'flight') {
        const origin = el.querySelector('#f-origin').value.trim() || '北京';
        const dest = el.querySelector('#f-dest').value.trim() || '上海';
        const date = el.querySelector('#f-date').value;
        const returnDate = el.querySelector('#f-return').value || null;
        const { data, demo, real } = await searchFlights({ origin, destination: dest, date, returnDate });
        box.innerHTML = renderFlightResults(data, { demo, real });
      } else {
        const dest = el.querySelector('#h-dest').value.trim() || '杭州';
        const ci = el.querySelector('#h-checkin').value;
        const co = el.querySelector('#h-checkout').value;
        const budget = el.querySelector('#h-budget').value;
        const { data, demo } = await searchHotels({ destination: dest, checkin: ci, checkout: co, budget });
        box.innerHTML = renderHotelResults(data, demo);
      }
    } catch (e) {
      box.innerHTML = `<div class="card p-6 text-sm text-red-600">出错：${escapeHtml(e.message)}</div>`;
    }
  });
}

function loadingBlock(isFlight) {
  return `<div class="card p-6">
    <div class="flex items-center gap-2 text-sm text-ink-600">
      <div class="flex gap-1"><span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span></div>
      <span>${isFlight ? '正在抓取携程真实航班（两遍舱位查询，约 40–90 秒）…' : 'AI 正在多平台比价…'}</span>
    </div>
    <div class="mt-4 space-y-2">
      ${Array(4).fill('<div class="skel h-16 rounded-lg"></div>').join('')}
    </div>
  </div>`;
}

function renderFlightResults(data, { demo, real }) {
  const flights = data.flights || [];
  if (!flights.length) return '<div class="card p-6 text-center text-ink-500">未找到航班</div>';
  const badge = real
    ? '<span class="chip active">携程真实抓取</span>'
    : demo ? '<span class="chip">AI 示例</span>' : '<span class="chip active">AI 生成</span>';
  const hasUpgrade = flights.some(f => f.upgrade_diff != null);
  return `
    <div class="card p-5">
      <div class="mb-3 flex items-center justify-between">
        <div class="text-sm text-ink-500">共 ${flights.length} 个航班 · 按经济舱价升序 ${badge}</div>
        <div class="text-xs text-ink-400">${new Date().toLocaleString('zh-CN')}</div>
      </div>
      <div class="space-y-3">
        ${flights.map(f => flightRow(f, real)).join('')}
      </div>
      ${data.suggestion ? `<div class="mt-4 rounded-lg bg-brand-50 p-4 text-sm text-brand-800">💡 <b>说明：</b> ${escapeHtml(data.suggestion)}</div>` : ''}
      ${hasUpgrade ? `<div class="mt-3 rounded-lg bg-ink-50 p-4 text-xs text-ink-600">
        <b>自费升舱差价</b> = 商务价 − 经济价。想"躺得值"重点看长途段机型；短途段商务多不平躺。国际航线务必按<b>往返</b>算（单程商务是惩罚性定价）。
      </div>` : ''}
    </div>
  `;
}

function flightRow(f, real) {
  const prices = f.prices || {};
  const platformNames = { ctrip: '携程', fliggy: '飞猪', qunar: '去哪儿' };
  const priceEntries = Object.entries(prices).filter(([, v]) => v != null);

  const cabinCells = [];
  if (f.economy != null) cabinCells.push(cabinCell('经济', f.economy, true));
  if (f.business != null) cabinCells.push(cabinCell('商务/头等', f.business, false));
  if (f.upgrade_diff != null) cabinCells.push(`
    <div class="rounded-lg bg-brand-500 text-white p-2 text-center">
      <div class="text-[10px] opacity-90">自费升舱补</div>
      <div class="mt-0.5 font-bold">${fmtCurrency(f.upgrade_diff)}</div>
    </div>`);

  return `
    <div class="rounded-xl border border-ink-100 p-4 hover:border-brand-300 transition">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-2">
            <div class="font-semibold">${escapeHtml(f.airline || '—')} <span class="font-mono text-xs text-ink-500 ml-1">${escapeHtml(f.flight_no || '')}</span></div>
            ${f.aircraft ? `<span class="chip">${escapeHtml(f.aircraft)}</span>` : ''}
            <span class="chip">${escapeHtml(f.stops || '直飞')}</span>
          </div>
          <div class="mt-2 flex items-center gap-3 text-sm">
            <div class="font-semibold text-base">${escapeHtml(f.depart || '')}</div>
            <div class="flex-1 max-w-24 border-t border-dashed border-ink-300 relative">
              ${f.duration ? `<div class="absolute inset-x-0 -top-2 text-center text-[10px] text-ink-400">${escapeHtml(f.duration)}</div>` : ''}
            </div>
            <div class="font-semibold text-base">${escapeHtml(f.arrive || '')}</div>
          </div>
        </div>
        <div class="text-right">
          <div class="text-2xl font-bold text-brand-600">${fmtCurrency(f.min_price ?? f.economy)}</div>
          <div class="text-xs text-ink-400">经济起</div>
        </div>
      </div>
      ${cabinCells.length > 1 ? `<div class="mt-3 grid grid-cols-${Math.min(3, cabinCells.length)} gap-2 border-t border-ink-100 pt-3">${cabinCells.join('')}</div>`
        : (!real && priceEntries.length ? `<div class="mt-3 grid grid-cols-3 gap-2 border-t border-ink-100 pt-3">
          ${priceEntries.sort((a, b) => a[1] - b[1]).map(([k, v], i) => `
            <div class="rounded-lg ${i === 0 ? 'bg-brand-50 border border-brand-200' : 'bg-ink-50'} p-2 text-center">
              <div class="text-[10px] text-ink-500">${platformNames[k] || k}</div>
              <div class="mt-0.5 font-semibold ${i === 0 ? 'text-brand-600' : ''}">${fmtCurrency(v)}</div>
            </div>`).join('')}
        </div>` : '')}
    </div>
  `;
}

function cabinCell(label, price, primary) {
  return `<div class="rounded-lg ${primary ? 'bg-brand-50 border border-brand-200' : 'bg-ink-50'} p-2 text-center">
    <div class="text-[10px] text-ink-500">${label}</div>
    <div class="mt-0.5 font-semibold ${primary ? 'text-brand-600' : ''}">${fmtCurrency(price)}</div>
  </div>`;
}

function renderHotelResults(data, demo) {
  const hotels = data.hotels || [];
  if (!hotels.length) return '<div class="card p-6 text-center text-ink-500">未找到酒店</div>';
  return `
    <div class="card p-5">
      <div class="mb-3 text-sm text-ink-500">共 ${hotels.length} 家酒店 · 按最低价排序 ${demo ? '<span class="chip">示例</span>' : '<span class="chip active">AI 生成</span>'}</div>
      <div class="grid gap-3 md:grid-cols-2">
        ${hotels.map(hotelCard).join('')}
      </div>
    </div>
  `;
}

function hotelCard(h) {
  const prices = h.prices || {};
  const sorted = Object.entries(prices).sort((a, b) => a[1] - b[1]);
  const stars = '⭐'.repeat(Math.min(5, Math.max(0, h.stars || 0)));
  const platformNames = { ctrip: '携程', fliggy: '飞猪', meituan: '美团' };
  return `
    <div class="rounded-xl border border-ink-100 p-4">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0 flex-1">
          <div class="font-semibold truncate">${escapeHtml(h.name)}</div>
          <div class="mt-1 flex items-center gap-2 text-xs">
            <span>${stars}</span>
            <span class="text-ink-500">${escapeHtml(h.area || '')}</span>
            <span class="text-brand-600 font-semibold">${h.score || ''}</span>
          </div>
          <div class="mt-2 flex flex-wrap gap-1">
            ${(h.features || []).map(f => `<span class="chip !py-0.5">${escapeHtml(f)}</span>`).join('')}
          </div>
        </div>
        <div class="text-right">
          <div class="text-lg font-bold text-brand-600">${fmtCurrency(h.min_price)}</div>
          <div class="text-[10px] text-ink-400">/晚起</div>
        </div>
      </div>
      <div class="mt-3 grid grid-cols-3 gap-1.5 border-t border-ink-100 pt-3">
        ${sorted.map(([k, v], i) => `
          <div class="rounded ${i === 0 ? 'bg-brand-50 border border-brand-200' : 'bg-ink-50'} p-1.5 text-center text-xs">
            <div class="text-[10px] text-ink-500">${platformNames[k] || k}</div>
            <div class="mt-0.5 font-semibold ${i === 0 ? 'text-brand-600' : ''}">${fmtCurrency(v)}</div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}
