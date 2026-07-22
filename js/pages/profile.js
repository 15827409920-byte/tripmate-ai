// ========== Profile page = 我的行程偏好（长期 Memory 中心）==========
import { getMemory, saveMemory, getTrips, updateMemory } from '../store.js';
import { NOTES } from '../data.js';
import { escapeHtml, toast } from '../ui.js';
import { navigate } from '../router.js';

const FIELDS = {
  mbti: { label: 'MBTI', options: ['INFP','ENFP','INTJ','ENTJ','ISFJ','ESFJ','ISTP','ESTP','其他/不确定'] },
  pace: { label: '旅行节奏', options: ['特种兵·一天5+景点','正常·3-4个','休闲·1-2个+发呆'] },
  wake_time: { label: '起床时段', options: ['5:00-7:00','7:00-9:00','9:00-11:00','11:00以后'] },
  sleep_time: { label: '睡觉时段', options: ['21:00-22:00','22:00-24:00','24:00-次日2:00','2:00以后'] },
  hotel_level: { label: '酒店等级', options: ['经济·青旅/快捷','舒适·三四星','高档·五星','豪华·度假/奢牌'] },
  budget_level: { label: '预算水位', options: ['穷游','适中','品质优先'] },
  companions_usual: { label: '通常出行', options: ['独自','情侣','朋友','家庭'] },
  priorities: { label: '最看重', options: ['美食','景点','文化体验','购物','放松','摄影'], multi: true },
};

export function renderProfile(el) {
  const mem = getMemory();
  const trips = getTrips();
  const p = mem.profile || {};
  el.innerHTML = `
  <div class="mx-auto max-w-4xl space-y-5">
    <div>
      <h1 class="text-2xl md:text-3xl font-bold">🎯 我的行程偏好</h1>
      <p class="mt-1 text-sm text-ink-500">你的长期旅行画像。AI 每次规划都会参考；对话中新澄清的需求会自动累积到这里。所有数据仅存本地。</p>
    </div>

    <div class="card p-6">
      <div class="mb-3 flex items-center justify-between">
        <h2 class="font-semibold">🧬 基础画像</h2>
        <button id="btn-edit" class="text-xs text-brand-600">编辑</button>
      </div>
      <div id="pref-view" class="grid gap-2 md:grid-cols-2 text-sm">
        ${row('MBTI', p.mbti)}
        ${row('旅行节奏', p.pace)}
        ${row('起床时段', p.wake_time)}
        ${row('睡觉时段', p.sleep_time)}
        ${row('酒店等级', p.hotel_level)}
        ${row('预算水位', p.budget_level)}
        ${row('最看重', (p.priorities || []).join(' / '))}
        ${row('通常出行', p.companions_usual)}
        ${row('饮食限制', (p.dietary || []).join(' / '))}
      </div>
      ${(p.custom_notes || []).length ? `<div class="mt-3 rounded-lg bg-ink-50 p-3 text-sm">
        <div class="text-xs text-ink-400 mb-1">自定义偏好 / 需求</div>
        ${p.custom_notes.map(c => `<div>· ${escapeHtml(c)}</div>`).join('')}
      </div>` : ''}
      <div id="pref-edit" class="hidden mt-3 space-y-4 text-sm"></div>
    </div>

    <div class="card p-6">
      <div class="mb-3 flex items-center justify-between">
        <h2 class="font-semibold">🧠 AI 学到的（对话/收藏中不断累积）</h2>
        <span class="text-xs text-ink-400">${(mem.learned || []).length} 条</span>
      </div>
      <div class="space-y-2 text-sm">
        ${(mem.learned || []).length === 0
          ? '<div class="text-ink-400">对话得越多，AI 越懂你 —— 去 <button data-nav="/assistant" class="text-brand-600 underline">聊几句</button> 或 <button data-nav="/discover?tab=notes" class="text-brand-600 underline">收藏种草</button></div>'
          : mem.learned.map((l, i) => `
            <div class="rounded-lg bg-ink-50 p-3 flex items-center justify-between gap-2">
              <div class="min-w-0">
                <div class="font-medium">${escapeHtml(l.content)}</div>
                <div class="text-xs text-ink-400 mt-0.5">置信度 ${l.confidence || 'medium'} · ${(l.evidence || []).join(', ')}${l.ts ? ' · ' + new Date(l.ts).toLocaleDateString('zh-CN') : ''}</div>
              </div>
              <button data-rm-learned="${i}" class="text-xs text-ink-400 hover:text-red-500 flex-shrink-0">✕</button>
            </div>`).join('')}
      </div>
      <div class="mt-3 flex gap-2">
        <input id="new-learned" placeholder="手动加一条长期偏好…" class="flex-1 rounded-lg border border-ink-200 px-3 py-1.5 text-xs" />
        <button id="add-learned" class="btn-dark !py-1.5 !px-3 !text-xs">＋</button>
      </div>
    </div>

    <div class="card p-6">
      <h2 class="font-semibold">⭐ 收藏的种草（${(mem.collected_notes || []).length}）</h2>
      <div class="mt-3 grid gap-2 sm:grid-cols-2 text-sm">
        ${(mem.collected_notes || []).length === 0
          ? '<div class="text-ink-400">还没收藏 · 去 <button data-nav="/discover?tab=notes" class="text-brand-600 underline">景点种草</button> 逛逛</div>'
          : mem.collected_notes.map(id => {
              const n = NOTES.find(x => x.id === id); if (!n) return '';
              return `<div class="rounded-lg bg-ink-50 p-3">
                <div class="text-xs text-ink-400">${n.dest} · ${({spot:'景点',food:'餐厅',hotel:'酒店',experience:'体验'})[n.category]}</div>
                <div class="font-medium truncate">${escapeHtml(n.title)}</div>
              </div>`;
            }).join('')}
      </div>
    </div>

    <div class="card p-6">
      <h2 class="font-semibold">🗂 旅行历史</h2>
      <div class="mt-3 space-y-2 text-sm">
        ${trips.length === 0 ? '<div class="text-ink-400">还没有行程</div>'
          : trips.map(t => `<a href="#/trips/${t.id}" class="block rounded-lg bg-ink-50 p-3 hover:bg-ink-100 transition">
              <div class="flex items-center justify-between">
                <div><div class="font-medium">${escapeHtml(t.title || '未命名')} · ${escapeHtml(t.destination || '')}</div>
                  <div class="text-xs text-ink-500">${t.days || 0}天 · ${new Date(t.created_at).toLocaleDateString('zh-CN')}</div></div>
                <span class="text-ink-400">→</span>
              </div></a>`).join('')}
      </div>
    </div>

    <div class="card p-6">
      <h2 class="font-semibold">⚙️ 数据</h2>
      <div class="mt-3 flex flex-wrap gap-2">
        <button id="btn-export-all" class="btn-ghost">导出所有数据 (JSON)</button>
        <button id="btn-import-file" class="btn-ghost">导入 JSON</button>
        <input id="import-input" type="file" accept="application/json" class="hidden" />
        <button id="btn-clear-all" class="btn-ghost text-red-600 !border-red-200">清空所有本地数据</button>
      </div>
    </div>
  </div>
  `;

  // learned add/remove
  el.querySelectorAll('[data-rm-learned]').forEach(b => b.addEventListener('click', () => {
    const i = Number(b.dataset.rmLearned);
    const m = getMemory(); m.learned.splice(i, 1); saveMemory(m); toast('已移除'); renderProfile(el);
  }));
  const addL = () => {
    const v = el.querySelector('#new-learned').value.trim(); if (!v) return;
    const m = getMemory(); m.learned = m.learned || [];
    m.learned.push({ content: v, confidence: 'high', evidence: ['手动添加'], ts: Date.now() });
    saveMemory(m); toast('已添加'); renderProfile(el);
  };
  el.querySelector('#add-learned').addEventListener('click', addL);
  el.querySelector('#new-learned').addEventListener('keydown', e => { if (e.key === 'Enter') addL(); });

  // edit basic profile
  el.querySelector('#btn-edit').addEventListener('click', () => {
    const edit = el.querySelector('#pref-edit');
    edit.innerHTML = editForm(mem) + `
      <div>
        <div class="mb-1 font-medium">饮食限制（逗号分隔）</div>
        <input id="e-dietary" class="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm" value="${escapeHtml((mem.profile.dietary||[]).join(', '))}" />
      </div>
      <div>
        <div class="mb-1 font-medium">自定义偏好 / 需求（每行一条）</div>
        <textarea id="e-custom" rows="3" class="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm">${escapeHtml((mem.profile.custom_notes||[]).join('\n'))}</textarea>
      </div>
      <div class="flex justify-end gap-2 pt-1">
        <button id="e-cancel" class="btn-ghost">取消</button>
        <button id="e-save" class="btn-primary">保存</button>
      </div>`;
    el.querySelector('#pref-view').classList.add('hidden');
    edit.classList.remove('hidden');
    bindEdit(el);
  });

  // data ops
  el.querySelector('#btn-export-all').addEventListener('click', () => {
    const data = {};
    for (const k of Object.keys(localStorage)) if (k.startsWith('tripmate.')) data[k] = JSON.parse(localStorage.getItem(k));
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'tripmate-backup.json'; a.click();
    toast('已导出');
  });
  el.querySelector('#btn-import-file').addEventListener('click', () => el.querySelector('#import-input').click());
  el.querySelector('#import-input').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      for (const [k, v] of Object.entries(data)) if (k.startsWith('tripmate.')) localStorage.setItem(k, JSON.stringify(v));
      toast('已导入'); renderProfile(el);
    } catch (err) { toast('导入失败：' + err.message); }
  });
  el.querySelector('#btn-clear-all').addEventListener('click', () => {
    if (confirm('⚠️ 这将清空所有本地数据（行程、偏好、对话），不可恢复。继续？')) {
      Object.keys(localStorage).filter(k => k.startsWith('tripmate.')).forEach(k => localStorage.removeItem(k));
      toast('已清空'); setTimeout(() => location.reload(), 500);
    }
  });
}

function row(k, v) {
  return `<div class="rounded-lg bg-ink-50 p-3 flex items-center justify-between">
    <span class="text-ink-500 text-xs">${k}</span><span class="font-medium text-right">${escapeHtml(v || '—')}</span>
  </div>`;
}

function editForm(mem) {
  const p = mem.profile || {};
  return Object.entries(FIELDS).map(([field, cfg]) => {
    const cur = p[field];
    return `<div>
      <div class="mb-1 font-medium">${cfg.label}</div>
      <div class="flex flex-wrap gap-1.5" data-field="${field}" ${cfg.multi ? 'data-multi="1"' : ''}>
        ${cfg.options.map(v => {
          const active = cfg.multi ? (cur || []).includes(v) : cur === v;
          return `<button class="chip pref-chip ${active ? 'active' : ''}" data-val="${escapeHtml(v)}">${escapeHtml(v)}</button>`;
        }).join('')}
      </div>
    </div>`;
  }).join('');
}

function bindEdit(el) {
  const edit = el.querySelector('#pref-edit');
  edit.querySelectorAll('.pref-chip').forEach(chip => chip.addEventListener('click', () => {
    const c = chip.parentElement;
    if (c.dataset.multi) chip.classList.toggle('active');
    else { c.querySelectorAll('.pref-chip').forEach(x => x.classList.remove('active')); chip.classList.add('active'); }
  }));
  edit.querySelector('#e-cancel').addEventListener('click', () => renderProfile(el));
  edit.querySelector('#e-save').addEventListener('click', () => {
    const one = f => edit.querySelector(`[data-field="${f}"] .active`)?.dataset.val || null;
    const many = f => [...edit.querySelectorAll(`[data-field="${f}"] .active`)].map(n => n.dataset.val);
    const profile = {};
    for (const [field, cfg] of Object.entries(FIELDS)) profile[field] = cfg.multi ? many(field) : one(field);
    profile.dietary = (edit.querySelector('#e-dietary').value || '').split(/[,，]/).map(s => s.trim()).filter(Boolean);
    profile.custom_notes = (edit.querySelector('#e-custom').value || '').split('\n').map(s => s.trim()).filter(Boolean);
    updateMemory({ onboarded: true, profile });
    toast('已保存'); renderProfile(el);
  });
}
