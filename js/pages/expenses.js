// ========== Expenses / Split bill ==========
import { getTrip, saveTrip } from '../store.js';
import { fmtCurrency, escapeHtml, toast } from '../ui.js';
import { navigate } from '../router.js';

export function renderExpenses(el, { query }) {
  const trip = getTrip(query.trip);
  if (!trip) {
    el.innerHTML = `<div class="card p-6 text-center">未指定行程 · <button data-nav="/trips" class="text-brand-600 underline">选一份</button></div>`;
    return;
  }
  trip.expenses = trip.expenses || { participants: ['我', '同伴'], items: [] };

  const ex = trip.expenses;

  el.innerHTML = `
  <div class="mx-auto max-w-3xl">
    <button data-nav="/trips/${trip.id}" class="text-xs text-ink-500 hover:text-ink-900 mb-2">← 返回行程</button>
    <h1 class="text-2xl md:text-3xl font-bold">💵 旅行账单</h1>
    <p class="mt-1 text-sm text-ink-500">${escapeHtml(trip.title)}</p>

    <div class="card p-5 mt-5">
      <h3 class="font-semibold mb-3">👥 参与人</h3>
      <div id="participants" class="flex flex-wrap gap-2">
        ${ex.participants.map((p, i) => `
          <span class="inline-flex items-center gap-1 rounded-full bg-ink-100 px-3 py-1 text-sm">
            ${escapeHtml(p)}
            <button data-rmp="${i}" class="text-ink-400 hover:text-red-500">✕</button>
          </span>
        `).join('')}
      </div>
      <div class="mt-2 flex gap-2">
        <input id="new-p" placeholder="添加参与人" class="rounded-lg border border-ink-200 px-3 py-1.5 text-sm" />
        <button id="add-p" class="btn-dark !py-1.5 !px-3 !text-xs">＋</button>
      </div>
    </div>

    <div class="card p-5 mt-4">
      <div class="flex items-center justify-between mb-3">
        <h3 class="font-semibold">💰 花费明细</h3>
        <button id="btn-add" class="btn-primary !py-1.5 !text-xs">+ 记一笔</button>
      </div>
      <div id="items-list" class="space-y-2">
        ${ex.items.length === 0 ? '<div class="text-sm text-ink-400 text-center py-6">还没有记录</div>' : ex.items.map((it, i) => itemRow(it, i, ex.participants)).join('')}
      </div>
    </div>

    <div class="card p-5 mt-4">
      <h3 class="font-semibold mb-3">📊 结算</h3>
      <div id="settle-result" class="space-y-2 text-sm"></div>
    </div>
  </div>

  <!-- Add modal -->
  <div id="add-modal" class="fixed inset-0 z-50 hidden items-center justify-center bg-ink-900/40 p-4">
    <div class="w-full max-w-md rounded-2xl bg-white p-6 shadow-card">
      <h3 class="text-lg font-semibold">记一笔</h3>
      <div class="mt-4 space-y-3 text-sm">
        <div>
          <label class="mb-1 block text-xs text-ink-500">项目</label>
          <input id="a-title" class="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm" placeholder="午餐、机票…" />
        </div>
        <div>
          <label class="mb-1 block text-xs text-ink-500">金额</label>
          <input id="a-amount" type="number" step="0.01" class="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm" placeholder="0.00" />
        </div>
        <div>
          <label class="mb-1 block text-xs text-ink-500">付款人</label>
          <select id="a-payer" class="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm">
            ${ex.participants.map(p => `<option>${escapeHtml(p)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="mb-1 block text-xs text-ink-500">分摊方式</label>
          <select id="a-mode" class="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm">
            <option value="aa">AA（所有人平摊）</option>
            <option value="payer_only">仅付款人自己</option>
          </select>
        </div>
      </div>
      <div class="mt-5 flex justify-end gap-2">
        <button id="a-cancel" class="btn-ghost">取消</button>
        <button id="a-save" class="btn-primary">保存</button>
      </div>
    </div>
  </div>
  `;

  const modal = el.querySelector('#add-modal');
  const openM = () => { modal.classList.remove('hidden'); modal.classList.add('flex'); };
  const closeM = () => { modal.classList.add('hidden'); modal.classList.remove('flex'); };

  el.querySelector('#btn-add').addEventListener('click', openM);
  el.querySelector('#a-cancel').addEventListener('click', closeM);
  el.querySelector('#a-save').addEventListener('click', () => {
    const title = el.querySelector('#a-title').value.trim();
    const amount = Number(el.querySelector('#a-amount').value);
    const payer = el.querySelector('#a-payer').value;
    const mode = el.querySelector('#a-mode').value;
    if (!title || !amount) { toast('填写项目和金额'); return; }
    trip.expenses.items.push({ title, amount, payer, mode, ts: Date.now() });
    saveTrip(trip);
    closeM();
    navigate(`/expenses?trip=${trip.id}`);
  });

  // Participants
  el.querySelector('#add-p').addEventListener('click', () => {
    const v = el.querySelector('#new-p').value.trim();
    if (!v) return;
    trip.expenses.participants.push(v);
    saveTrip(trip);
    navigate(`/expenses?trip=${trip.id}`);
  });
  el.querySelectorAll('[data-rmp]').forEach(b => {
    b.addEventListener('click', () => {
      const i = Number(b.dataset.rmp);
      trip.expenses.participants.splice(i, 1);
      saveTrip(trip);
      navigate(`/expenses?trip=${trip.id}`);
    });
  });
  el.querySelectorAll('[data-rmi]').forEach(b => {
    b.addEventListener('click', () => {
      const i = Number(b.dataset.rmi);
      trip.expenses.items.splice(i, 1);
      saveTrip(trip);
      navigate(`/expenses?trip=${trip.id}`);
    });
  });

  renderSettle(el, trip);
}

function itemRow(it, i, participants) {
  return `<div class="flex items-center gap-3 rounded-lg bg-ink-50 p-3">
    <div class="flex-1 min-w-0">
      <div class="text-sm font-medium truncate">${escapeHtml(it.title)}</div>
      <div class="mt-0.5 text-xs text-ink-500">${escapeHtml(it.payer)} 付 · ${it.mode === 'aa' ? 'AA' : '仅付款人'}</div>
    </div>
    <div class="font-mono text-sm font-semibold">${fmtCurrency(it.amount)}</div>
    <button data-rmi="${i}" class="text-ink-300 hover:text-red-500 text-xs">✕</button>
  </div>`;
}

function renderSettle(el, trip) {
  const ex = trip.expenses;
  const box = el.querySelector('#settle-result');
  if (ex.items.length === 0) { box.innerHTML = '<div class="text-ink-400">记一笔后自动计算</div>'; return; }
  const N = ex.participants.length;
  if (N === 0) { box.innerHTML = '<div class="text-ink-400">先添加参与人</div>'; return; }
  const balance = {};
  ex.participants.forEach(p => balance[p] = 0);
  let total = 0;
  ex.items.forEach(it => {
    total += it.amount;
    balance[it.payer] = (balance[it.payer] || 0) + it.amount;
    if (it.mode === 'aa') {
      const share = it.amount / N;
      ex.participants.forEach(p => balance[p] -= share);
    }
    // payer_only: no split
  });

  // simplify: pos -> receives; neg -> pays
  const settlements = [];
  const debtors = ex.participants.filter(p => balance[p] < -0.01).map(p => ({ p, v: -balance[p] }));
  const creditors = ex.participants.filter(p => balance[p] > 0.01).map(p => ({ p, v: balance[p] }));
  let i = 0, j = 0;
  while (i < debtors.length && j < creditors.length) {
    const amt = Math.min(debtors[i].v, creditors[j].v);
    settlements.push({ from: debtors[i].p, to: creditors[j].p, amt });
    debtors[i].v -= amt; creditors[j].v -= amt;
    if (debtors[i].v < 0.01) i++;
    if (creditors[j].v < 0.01) j++;
  }

  box.innerHTML = `
    <div class="rounded-lg bg-brand-50 p-3 flex justify-between font-semibold">
      <span>总花费</span>
      <span class="text-brand-700">${fmtCurrency(total)}</span>
    </div>
    ${settlements.length === 0
      ? '<div class="text-ink-500">💚 已两清，无需转账</div>'
      : settlements.map(s => `
        <div class="rounded-lg bg-ink-50 p-3 flex items-center justify-between">
          <span><b>${escapeHtml(s.from)}</b> → <b>${escapeHtml(s.to)}</b></span>
          <span class="font-mono font-semibold text-brand-700">${fmtCurrency(Math.round(s.amt * 100) / 100)}</span>
        </div>
      `).join('')}
  `;
}
