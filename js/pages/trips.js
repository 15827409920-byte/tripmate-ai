// ========== Trips list + detail ==========
import { getTrips, getTrip, saveTrip, deleteTrip, uid } from '../store.js';
import { md, escapeHtml, fmtCurrency, toast } from '../ui.js';
import { navigate } from '../router.js';
import { chat } from '../ai.js';

// -------- List --------
export function renderTripsList(el) {
  const trips = getTrips();
  el.innerHTML = `
  <div class="mx-auto max-w-6xl">
    <div class="mb-6 flex items-center justify-between">
      <div>
        <h1 class="text-2xl md:text-3xl font-bold">我的行程</h1>
        <p class="mt-1 text-sm text-ink-500">共 ${trips.length} 份行程 · 所有数据保存在本浏览器</p>
      </div>
      <div class="flex gap-2">
        <button data-nav="/import" class="btn-ghost">📋 从笔记生成</button>
        <button id="btn-blank" class="btn-primary">＋ 新建空白行程</button>
      </div>
    </div>

    ${trips.length === 0 ? emptyState() : `
      <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        ${trips.map(tripCard).join('')}
      </div>
    `}
  </div>
  `;

  el.querySelector('#btn-blank')?.addEventListener('click', () => {
    const t = {
      id: uid('trip'),
      title: '新行程',
      destination: '',
      days: 3,
      companions: 2,
      status: 'draft',
      itinerary: { title: '新行程', destination: '', days: 3, summary: '', days_plan: [], todo_list: [], budget_breakdown: {} },
      created_at: new Date().toISOString(),
    };
    saveTrip(t);
    navigate(`/trips/${t.id}`);
  });

  el.querySelectorAll('[data-del]').forEach(b => {
    b.addEventListener('click', e => {
      e.stopPropagation();
      const id = b.dataset.del;
      if (confirm('删除该行程？')) { deleteTrip(id); navigate('/trips'); }
    });
  });
}

function emptyState() {
  return `<div class="card p-12 text-center">
    <div class="text-5xl">🗺</div>
    <h3 class="mt-3 text-lg font-semibold">还没有行程</h3>
    <p class="mt-1 text-sm text-ink-500">粘贴几篇小红书笔记，或直接对话让 AI 帮你规划。</p>
    <div class="mt-5 flex justify-center gap-2">
      <button data-nav="/import" class="btn-primary">粘贴笔记生成</button>
      <button data-nav="/assistant" class="btn-ghost">和 AI 对话</button>
    </div>
  </div>`;
}

function tripCard(t) {
  const it = t.itinerary || {};
  const dayCount = (it.days_plan?.length) || t.days || 0;
  return `<div class="card p-5 cursor-pointer hover:shadow-card transition group" onclick="location.hash='#/trips/${t.id}'">
    <div class="flex items-start justify-between">
      <div class="min-w-0 flex-1">
        <div class="text-xs text-ink-400">${escapeHtml(t.destination || '未指定')} · ${dayCount}天</div>
        <div class="mt-1 font-semibold truncate">${escapeHtml(t.title || '未命名')}</div>
      </div>
      <button data-del="${t.id}" class="text-ink-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition">🗑</button>
    </div>
    <div class="mt-2 text-xs text-ink-500 line-clamp-2 h-8">${escapeHtml((it.summary || '尚未生成详情').slice(0, 100))}</div>
    <div class="mt-3 flex items-center gap-3 text-xs text-ink-500">
      <span>👥 ${t.companions || 1}人</span>
      ${it.budget_per_person ? `<span>💰 ${fmtCurrency(it.budget_per_person)}/人</span>` : ''}
      <span class="ml-auto text-ink-400">${new Date(t.created_at).toLocaleDateString('zh-CN')}</span>
    </div>
  </div>`;
}

// -------- Detail --------
export function renderTripDetail(el, { params, query }) {
  const trip = getTrip(params.id);
  if (!trip) {
    el.innerHTML = `<div class="card p-8 text-center text-ink-500">行程不存在。<button data-nav="/trips" class="mt-4 btn-ghost inline-block">返回列表</button></div>`;
    return;
  }
  const mode = query.mode || 'doc';
  const it = trip.itinerary || {};

  el.innerHTML = `
  <div class="mx-auto max-w-6xl">
    <div class="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div class="min-w-0 flex-1">
        <button data-nav="/trips" class="text-xs text-ink-500 hover:text-ink-900 mb-2">← 返回列表</button>
        <h1 class="text-2xl md:text-3xl font-bold truncate">${escapeHtml(it.title || trip.title)}</h1>
        <div class="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink-500">
          <span>📍 ${escapeHtml(it.destination || trip.destination || '—')}</span>
          <span>·</span>
          <span>${it.days || trip.days}天 · ${trip.companions || 1}人</span>
          ${it.budget_per_person ? `<span>·</span><span>💰 约 ${fmtCurrency(it.budget_per_person)}/人</span>` : ''}
        </div>
      </div>
      <div class="flex flex-wrap gap-2">
        <div class="inline-flex rounded-lg border border-ink-200 bg-white p-0.5 text-xs">
          <a href="#/trips/${trip.id}?mode=doc" class="px-3 py-1.5 rounded-md ${mode==='doc'?'bg-ink-900 text-white':''}">📄 文档</a>
          <a href="#/trips/${trip.id}?mode=map" class="px-3 py-1.5 rounded-md ${mode==='map'?'bg-ink-900 text-white':''}">🗺 地图</a>
        </div>
        <button id="btn-ai-modify" class="btn-ghost">✨ AI 修改</button>
        <button id="btn-export" class="btn-ghost">📤 导出</button>
        <button id="btn-share" class="btn-primary">🔗 生成分享</button>
      </div>
    </div>

    ${mode === 'map' ? renderMap(trip) : renderDoc(trip)}
  </div>

  <!-- AI Modify Modal -->
  <div id="ai-mod-modal" class="fixed inset-0 z-50 hidden items-center justify-center bg-ink-900/40 p-4">
    <div class="w-full max-w-md rounded-2xl bg-white p-6 shadow-card">
      <h3 class="text-lg font-semibold">告诉 AI 你想改什么</h3>
      <p class="mt-1 text-sm text-ink-500">例：Day2 上午改成博物馆 / 预算再省点 / 加一个夜市</p>
      <textarea id="mod-input" rows="4" class="mt-3 w-full rounded-lg border border-ink-200 p-3 text-sm" placeholder="你的修改指令…"></textarea>
      <div class="mt-4 flex justify-end gap-2">
        <button id="mod-cancel" class="btn-ghost">取消</button>
        <button id="mod-apply" class="btn-primary">应用修改</button>
      </div>
    </div>
  </div>

  <!-- Share Modal -->
  <div id="share-modal" class="fixed inset-0 z-50 hidden items-center justify-center bg-ink-900/40 p-4">
    <div class="w-full max-w-lg rounded-2xl bg-white p-6 shadow-card max-h-[85vh] overflow-auto">
      <h3 class="text-lg font-semibold">🔗 生成小红书笔记草稿</h3>
      <p class="mt-1 text-sm text-ink-500">基于当前行程，AI 帮你生成一篇可发布的笔记草稿。</p>
      <div id="share-content" class="mt-3 rounded-lg bg-ink-50 p-4 text-sm leading-relaxed whitespace-pre-wrap"></div>
      <div class="mt-4 flex justify-end gap-2">
        <button id="share-cancel" class="btn-ghost">关闭</button>
        <button id="share-copy" class="btn-primary">复制文本</button>
      </div>
    </div>
  </div>
  `;

  // handlers
  bindDetailHandlers(el, trip);
}

function renderDoc(trip) {
  const it = trip.itinerary || {};
  const days = it.days_plan || [];
  const bb = it.budget_breakdown || {};
  const total = Object.values(bb).reduce((a, b) => a + (Number(b) || 0), 0);

  return `
    <div class="grid gap-5 lg:grid-cols-[1fr_320px]">
      <div class="space-y-6">
        ${it.summary ? `<div class="card p-5"><h3 class="mb-2 font-semibold">📝 概览</h3><p class="text-sm leading-relaxed text-ink-600">${escapeHtml(it.summary)}</p></div>` : ''}
        ${days.map(renderDay).join('')}
      </div>

      <aside class="space-y-4">
        <div class="card p-5">
          <h3 class="mb-3 font-semibold">📋 待办清单</h3>
          <div id="todo-list" class="space-y-1.5 text-sm">
            ${(trip.todo_list || it.todo_list || []).map((td, i) => `
              <label class="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" data-todo="${i}" ${td.done ? 'checked' : ''} class="rounded" />
                <span class="${td.done ? 'line-through text-ink-400' : ''}">${escapeHtml(td.content)}</span>
              </label>
            `).join('') || '<div class="text-xs text-ink-400">无待办</div>'}
          </div>
          <div class="mt-3 flex gap-2">
            <input id="new-todo" placeholder="新增待办..." class="flex-1 rounded-lg border border-ink-200 px-2 py-1.5 text-xs" />
            <button id="add-todo" class="btn-dark !py-1.5 !px-3 !text-xs">＋</button>
          </div>
        </div>

        <div class="card p-5">
          <h3 class="mb-3 font-semibold">💰 预算</h3>
          <div class="space-y-2 text-sm">
            ${[
              ['🚗 交通', bb.transport],
              ['🏨 住宿', bb.accommodation],
              ['🍜 餐饮', bb.food],
              ['🎫 门票', bb.tickets],
              ['📎 其他', bb.other],
            ].map(([k, v]) => `<div class="flex justify-between"><span class="text-ink-500">${k}</span><span>${fmtCurrency(v)}</span></div>`).join('')}
            <div class="border-t border-ink-100 pt-2 flex justify-between font-semibold">
              <span>总计 / 人</span><span>${fmtCurrency(total)}</span>
            </div>
          </div>
          <button data-nav="/expenses?trip=${trip.id}" class="mt-3 w-full btn-ghost text-xs">➜ 打开算账</button>
        </div>

        <div class="card p-5">
          <h3 class="mb-3 font-semibold">🔗 相关</h3>
          <div class="space-y-1.5 text-sm">
            <button data-nav="/compare?type=flight&dest=${encodeURIComponent(it.destination || '')}" class="w-full text-left rounded-lg bg-ink-50 p-2.5 hover:bg-ink-100"><div class="font-medium">✈️ 查机票</div></button>
            <button data-nav="/compare?type=hotel&dest=${encodeURIComponent(it.destination || '')}" class="w-full text-left rounded-lg bg-ink-50 p-2.5 hover:bg-ink-100"><div class="font-medium">🏨 查酒店</div></button>
          </div>
        </div>
      </aside>
    </div>
  `;
}

function renderDay(day) {
  return `
    <div class="card p-5">
      <div class="mb-3 flex items-center justify-between border-b border-ink-100 pb-3">
        <div>
          <div class="text-xs text-ink-400">DAY ${day.day} · ${day.date || ''}</div>
          <div class="mt-0.5 text-base font-semibold">${escapeHtml(day.theme || '未命名')}</div>
        </div>
        <div class="text-xs text-ink-400">${day.items?.length || 0} 项</div>
      </div>
      <div class="space-y-0">
        ${(day.items || []).map(renderItem).join('')}
      </div>
    </div>
  `;
}

function renderItem(it) {
  const typeIcon = { transport: '🚗', hotel: '🏨', meal: '🍽', spot: '📍', activity: '🎯' }[it.type] || '📍';
  return `
    <div class="tl-item">
      <span class="tl-dot"></span>
      <div class="flex flex-wrap items-baseline gap-2">
        <span class="font-mono text-xs text-ink-400">${escapeHtml(it.time || '')}</span>
        <span class="text-sm">${typeIcon}</span>
        <span class="font-medium">${escapeHtml(it.title || '')}</span>
        ${it.duration ? `<span class="text-xs text-ink-400">${escapeHtml(it.duration)}</span>` : ''}
      </div>
      ${it.desc ? `<div class="mt-1 text-sm text-ink-600">${escapeHtml(it.desc)}</div>` : ''}
      <div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-500">
        ${it.location ? `<span>📍 ${escapeHtml(it.location)}</span>` : ''}
        ${it.cost ? `<span>💰 ${escapeHtml(it.cost)}</span>` : ''}
        ${it.source ? `<span class="text-ink-400">来源：${escapeHtml(it.source)}</span>` : ''}
      </div>
      ${it.tips ? `<div class="mt-1.5 rounded-md bg-brand-50 px-2.5 py-1.5 text-xs text-brand-800">💡 ${escapeHtml(it.tips)}</div>` : ''}
    </div>
  `;
}

// ---- Map mode (十六番式：信息密度开关 + 点选取消 + 添加地点 + 一键重排) ----
// 交互状态存在 trip.map_state：{ cancelled: [uid...], dense: bool }
function renderMap(trip) {
  const state = trip.map_state || { cancelled: [], dense: true };
  const items = collectMapItems(trip); // 每个 item 带稳定 _mid
  const activeItems = items.filter(it => !state.cancelled.includes(it._mid));

  return `
    <div class="mb-3 flex flex-wrap items-center gap-2">
      <label class="inline-flex items-center gap-2 rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-xs cursor-pointer">
        <span>显示全部信息</span>
        <span class="relative inline-flex">
          <input id="map-dense" type="checkbox" class="peer sr-only" ${state.dense ? 'checked' : ''} />
          <span class="h-5 w-9 rounded-full bg-ink-200 after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:bg-brand-500 peer-checked:after:translate-x-4"></span>
        </span>
      </label>
      <button id="map-add" class="btn-ghost !py-1.5 !text-xs">＋ 添加想去的地点</button>
      <button id="map-replan" class="btn-primary !py-1.5 !text-xs">🔄 一键重新规划</button>
      <span class="ml-auto text-xs text-ink-400">${activeItems.length} 个已规划 · ${state.cancelled.length} 个已取消</span>
    </div>

    <div class="grid gap-5 lg:grid-cols-[1fr_360px]">
      <div class="card overflow-hidden">
        <div class="mini-map relative h-[560px] w-full">
          <svg viewBox="0 0 800 560" class="absolute inset-0 h-full w-full" id="map-svg">
            ${renderRouteSvg(items, state)}
          </svg>
        </div>
      </div>
      <aside class="space-y-2 custom-scroll max-h-[560px] overflow-y-auto pr-1">
        <div class="text-xs text-ink-500 px-1 mb-1">点卡片可取消/恢复；取消后灰显、连线跳过</div>
        ${items.map((it) => mapPointCard(it, state)).join('')}
        ${items.length === 0 ? '<div class="text-sm text-ink-400 p-4 text-center">当前行程尚无点位<br>点上方「添加想去的地点」</div>' : ''}
      </aside>
    </div>
  `;
}

function mapPointCard(it, state) {
  const cancelled = state.cancelled.includes(it._mid);
  const typeIcon = { transport: '🚗', hotel: '🏨', meal: '🍽', spot: '📍', activity: '🎯' }[it.type] || '📍';
  return `<div class="card p-3 flex items-start gap-3 ${cancelled ? 'opacity-45' : ''}" data-mid="${it._mid}">
    <div class="grid h-8 w-8 place-items-center rounded-full ${cancelled ? 'bg-ink-300' : 'bg-brand-500'} text-white text-xs font-bold flex-shrink-0">${it._order}</div>
    <div class="min-w-0 flex-1">
      <div class="text-xs text-ink-400">Day ${it.day} · ${it.time || ''} ${typeIcon}</div>
      <div class="text-sm font-medium truncate ${cancelled ? 'line-through' : ''}">${escapeHtml(it.title)}</div>
      ${state.dense && it.desc ? `<div class="mt-0.5 text-xs text-ink-500 line-clamp-2">${escapeHtml(it.desc)}</div>` : ''}
      ${state.dense && (it.cost || it.duration) ? `<div class="mt-1 text-[11px] text-ink-400">${[it.duration, it.cost].filter(Boolean).join(' · ')}</div>` : ''}
    </div>
    <div class="flex flex-col gap-1">
      <button data-toggle-cancel="${it._mid}" class="text-xs rounded px-2 py-1 ${cancelled ? 'bg-brand-50 text-brand-600' : 'bg-ink-100 text-ink-500'} hover:opacity-80">${cancelled ? '恢复' : '取消'}</button>
    </div>
  </div>`;
}

function collectMapItems(trip) {
  const items = [];
  (trip.itinerary?.days_plan || []).forEach(day => {
    (day.items || []).forEach((it, idx) => {
      if (['spot', 'hotel', 'meal', 'activity'].includes(it.type)) {
        // 稳定 id：day + type + title
        const _mid = `${day.day}-${idx}-${(it.title || '').slice(0, 8)}`;
        items.push({ ...it, day: day.day, _mid });
      }
    });
  });
  items.forEach((it, i) => { it._order = i + 1; });
  return items;
}

function renderRouteSvg(items, state) {
  const active = items.filter(it => !state.cancelled.includes(it._mid));
  if (items.length === 0) return `<text x="400" y="280" text-anchor="middle" fill="#b0b8c6" font-size="14">尚无地点</text>`;
  const W = 800, H = 560, pad = 70;
  const pos = items.map((it, i) => ({
    x: pad + ((i * 137 + 40) % (W - pad * 2)),
    y: pad + ((i * 89 + 30) % (H - pad * 2)),
    it,
    cancelled: state.cancelled.includes(it._mid),
  }));
  // 连线只连未取消的点
  const activePos = pos.filter(p => !p.cancelled);
  const path = activePos.map((p, i) => (i === 0 ? `M${p.x} ${p.y}` : `L${p.x} ${p.y}`)).join(' ');
  return `
    <path d="${path}" fill="none" stroke="#ff8a08" stroke-width="2" stroke-dasharray="5 4" opacity="0.55" />
    ${pos.map((p) => {
      const color = p.cancelled ? '#b0b8c6' : '#ff8a08';
      const order = activePos.indexOf(p) >= 0 ? (activePos.indexOf(p) + 1) : '×';
      return `<g class="map-node" data-mid="${escapeHtml(p.it._mid)}" style="cursor:pointer">
        <circle cx="${p.x}" cy="${p.y}" r="15" fill="${color}" opacity="0.15" />
        <circle cx="${p.x}" cy="${p.y}" r="10" fill="${color}" ${p.cancelled ? 'stroke="#818da2" stroke-dasharray="2 2"' : ''} />
        <text x="${p.x}" y="${p.y + 3.5}" text-anchor="middle" fill="white" font-size="10" font-weight="bold">${order}</text>
        ${state.dense ? `<text x="${p.x}" y="${p.y - 17}" text-anchor="middle" fill="${p.cancelled ? '#b0b8c6' : '#333a49'}" font-size="11" font-weight="600" ${p.cancelled ? 'text-decoration="line-through"' : ''}>${escapeText(p.it.title, 9)}</text>` : ''}
      </g>`;
    }).join('')}
  `;
}

function escapeText(s, max) {
  const t = String(s || '').replace(/</g, '&lt;');
  return t.length > max ? t.slice(0, max) + '…' : t;
}

// ---- Map interactions ----
function bindMapHandlers(el, trip) {
  const dense = el.querySelector('#map-dense');
  if (!dense) return; // 非地图模式
  trip.map_state = trip.map_state || { cancelled: [], dense: true };

  const rerenderMap = () => {
    // 只重绘地图区，避免整页跳转
    navigate(`/trips/${trip.id}?mode=map`);
  };

  // 信息密度开关
  dense.addEventListener('change', () => {
    trip.map_state.dense = dense.checked;
    saveTrip(trip);
    rerenderMap();
  });

  // 点选取消/恢复（卡片按钮 + 地图节点）
  const toggleCancel = (mid) => {
    const c = trip.map_state.cancelled;
    const i = c.indexOf(mid);
    if (i >= 0) c.splice(i, 1); else c.push(mid);
    saveTrip(trip);
    rerenderMap();
  };
  el.querySelectorAll('[data-toggle-cancel]').forEach(b => {
    b.addEventListener('click', () => toggleCancel(b.dataset.toggleCancel));
  });
  el.querySelectorAll('.map-node').forEach(n => {
    n.addEventListener('click', () => toggleCancel(n.dataset.mid));
  });

  // 添加想去的地点
  el.querySelector('#map-add')?.addEventListener('click', () => {
    const name = prompt('想去的地点名称？');
    if (!name) return;
    const dayN = trip.itinerary?.days_plan?.length || 1;
    // 加到最后一天
    const plan = trip.itinerary.days_plan;
    if (!plan.length) plan.push({ day: 1, date: '', theme: '自定义', items: [] });
    plan[plan.length - 1].items.push({ time: '', type: 'spot', title: name, desc: '手动添加', location: name, cost: '', source: '我添加的' });
    saveTrip(trip);
    toast('已添加，可点「一键重新规划」让 AI 排线');
    rerenderMap();
  });

  // 一键重新规划（基于未取消的点让 AI 重排）
  el.querySelector('#map-replan')?.addEventListener('click', async () => {
    const items = collectMapItems(trip);
    const active = items.filter(it => !trip.map_state.cancelled.includes(it._mid));
    if (active.length === 0) { toast('没有可规划的地点'); return; }
    toast('AI 正在重新排线…');
    try {
      const messages = [
        { role: 'system', content: '你是行程重排器。给你一批地点，请按地理就近、不走回头路的原则重新编排为按天的行程 JSON，保留原有字段结构，只输出 JSON。' },
        { role: 'user', content: `目的地：${trip.destination}\n天数：${trip.days}\n保留的地点（已取消的已剔除）：\n${JSON.stringify(active.map(a => ({ title: a.title, type: a.type, desc: a.desc, cost: a.cost })), null, 2)}\n\n输出 JSON：{"days_plan":[{"day":1,"date":"","theme":"","items":[{"time":"","type":"","title":"","desc":"","location":"","duration":"","cost":"","source":"","tips":""}]}]}` },
      ];
      const { content } = await chat(messages, { temperature: 0.5, max_tokens: 2500 });
      const cleaned = content.replace(/^```json\s*/i, '').replace(/^```\s*/, '').replace(/```\s*$/, '').trim();
      let parsed;
      try { parsed = JSON.parse(cleaned); } catch (e) { const m = cleaned.match(/\{[\s\S]*\}/); if (m) parsed = JSON.parse(m[0]); }
      if (parsed && parsed.days_plan) {
        trip.itinerary.days_plan = parsed.days_plan;
        trip.map_state.cancelled = []; // 重排后清空取消状态
        saveTrip(trip);
        toast('已重新规划！');
        rerenderMap();
      } else {
        toast('AI 返回无法解析（演示模式下不支持重排）');
      }
    } catch (e) {
      toast('重排失败：' + e.message);
    }
  });
}

// ---- Handlers ----
function bindDetailHandlers(el, trip) {
  bindMapHandlers(el, trip);
  // todos
  el.querySelectorAll('[data-todo]').forEach(cb => {
    cb.addEventListener('change', () => {
      const idx = Number(cb.dataset.todo);
      const list = trip.todo_list || trip.itinerary?.todo_list || [];
      list[idx].done = cb.checked;
      trip.todo_list = list;
      saveTrip(trip);
      cb.nextElementSibling?.classList.toggle('line-through', cb.checked);
      cb.nextElementSibling?.classList.toggle('text-ink-400', cb.checked);
    });
  });
  const addTodoBtn = el.querySelector('#add-todo');
  const newTodoInp = el.querySelector('#new-todo');
  if (addTodoBtn && newTodoInp) {
    const add = () => {
      const v = newTodoInp.value.trim();
      if (!v) return;
      trip.todo_list = trip.todo_list || trip.itinerary?.todo_list || [];
      trip.todo_list.push({ content: v, done: false });
      saveTrip(trip);
      newTodoInp.value = '';
      // rerender minimal
      navigate(`/trips/${trip.id}`);
    };
    addTodoBtn.addEventListener('click', add);
    newTodoInp.addEventListener('keydown', e => { if (e.key === 'Enter') add(); });
  }

  // export
  el.querySelector('#btn-export')?.addEventListener('click', () => {
    const md = exportMarkdown(trip);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${trip.title || 'trip'}.md`;
    a.click();
    toast('已导出 Markdown');
  });

  // AI modify
  const modModal = el.querySelector('#ai-mod-modal');
  el.querySelector('#btn-ai-modify')?.addEventListener('click', () => {
    modModal.classList.remove('hidden'); modModal.classList.add('flex');
  });
  el.querySelector('#mod-cancel')?.addEventListener('click', () => {
    modModal.classList.add('hidden'); modModal.classList.remove('flex');
  });
  el.querySelector('#mod-apply')?.addEventListener('click', async () => {
    const inst = el.querySelector('#mod-input').value.trim();
    if (!inst) return;
    modModal.classList.add('hidden'); modModal.classList.remove('flex');
    toast('AI 正在修改中…');
    try {
      const messages = [
        { role: 'system', content: '你是行程修改器。用户会给出一份 JSON 行程和一句自然语言修改指令，请返回修改后的完整 JSON（同结构），只输出 JSON。' },
        { role: 'user', content: `原行程：\n${JSON.stringify(trip.itinerary, null, 2)}\n\n修改指令：${inst}\n\n请输出修改后的完整 JSON。` },
      ];
      const { content } = await chat(messages, { temperature: 0.5, max_tokens: 3000 });
      const cleaned = content.replace(/^```json\s*/i, '').replace(/^```\s*/, '').replace(/```\s*$/, '').trim();
      let newIt;
      try { newIt = JSON.parse(cleaned); } catch (e) {
        const m = cleaned.match(/\{[\s\S]*\}/);
        if (m) newIt = JSON.parse(m[0]);
      }
      if (newIt) {
        trip.itinerary = newIt;
        saveTrip(trip);
        toast('已应用修改');
        navigate(`/trips/${trip.id}`);
      } else {
        toast('AI 返回内容无法解析');
      }
    } catch (e) {
      toast('修改失败：' + e.message);
    }
  });

  // Share
  const shareModal = el.querySelector('#share-modal');
  el.querySelector('#btn-share')?.addEventListener('click', async () => {
    shareModal.classList.remove('hidden'); shareModal.classList.add('flex');
    const box = el.querySelector('#share-content');
    box.textContent = '生成中…';
    try {
      const messages = [
        { role: 'system', content: '你是小红书旅行笔记文案作者。风格：真实、口语化、多用 emoji、标题带钩子、有干货、加避坑贴士。返回：标题 + 正文（含标签）。' },
        { role: 'user', content: `基于以下行程写一篇小红书笔记：\n${JSON.stringify(trip.itinerary, null, 2)}\n\n要求：\n- 3 个候选标题（第一行以"标题："开头分行给）\n- 正文 300-500 字\n- 末尾附 8-12 个话题标签\n- 结构：钩子→亮点景点→避坑→花费→总结` },
      ];
      const { content } = await chat(messages, { temperature: 0.9, max_tokens: 1600 });
      box.textContent = content;
    } catch (e) {
      box.textContent = '生成失败：' + e.message;
    }
  });
  el.querySelector('#share-cancel')?.addEventListener('click', () => {
    shareModal.classList.add('hidden'); shareModal.classList.remove('flex');
  });
  el.querySelector('#share-copy')?.addEventListener('click', () => {
    const txt = el.querySelector('#share-content').textContent;
    navigator.clipboard.writeText(txt).then(() => toast('已复制到剪贴板'));
  });
}

function exportMarkdown(trip) {
  const it = trip.itinerary || {};
  const lines = [];
  lines.push(`# ${it.title || trip.title}`);
  lines.push('');
  lines.push(`📍 ${it.destination || trip.destination} · ${it.days || trip.days}天 · ${trip.companions || 1}人`);
  if (it.budget_per_person) lines.push(`💰 预算约 ${fmtCurrency(it.budget_per_person)}/人`);
  lines.push('');
  if (it.summary) { lines.push('## 概览\n' + it.summary); lines.push(''); }
  (it.days_plan || []).forEach(day => {
    lines.push(`## Day ${day.day} · ${day.date || ''}  ${day.theme || ''}`);
    (day.items || []).forEach(x => {
      lines.push(`- **${x.time || ''}** ${x.title || ''}${x.duration ? ` (${x.duration})` : ''}${x.cost ? ` · ${x.cost}` : ''}`);
      if (x.desc) lines.push(`  - ${x.desc}`);
      if (x.tips) lines.push(`  - 💡 ${x.tips}`);
      if (x.source) lines.push(`  - 来源：${x.source}`);
    });
    lines.push('');
  });
  if ((trip.todo_list || []).length) {
    lines.push('## 待办');
    (trip.todo_list).forEach(t => lines.push(`- [${t.done ? 'x' : ' '}] ${t.content}`));
  }
  return lines.join('\n');
}
