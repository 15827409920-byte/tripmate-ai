// ========== Notes Import page ==========
import { parseNotes, generateItinerary } from '../ai.js';
import { saveImport, saveTrip, uid, isAiReady } from '../store.js';
import { toast, escapeHtml, md, openSettingsModal } from '../ui.js';
import { navigate } from '../router.js';

export function renderImport(el) {
  el.innerHTML = `
  <div class="mx-auto max-w-4xl">
    <div class="mb-6">
      <h1 class="text-2xl md:text-3xl font-bold">粘贴笔记 → 一键生成行程</h1>
      <p class="mt-2 text-sm text-ink-500">
        由于浏览器无法直接爬取小红书（反爬），请把笔记正文（打开笔记 → 复制正文）或包含笔记内容的分享文本粘贴到下方。AI 会自动抽取景点、餐厅、住宿、避坑贴士，并合成结构化行程。
      </p>
    </div>

    <div id="stage-input" class="card p-5 md:p-6">
      <label class="text-sm font-semibold">笔记内容（可粘贴多篇，用 ---- 分隔或直接连贴）</label>
      <textarea id="notes-input" rows="12" class="custom-scroll mt-2 w-full rounded-xl border border-ink-200 bg-ink-50/50 p-3 font-mono text-xs leading-relaxed focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100" placeholder="示例：
【笔记1】杭州三天两夜超全攻略
day1：西湖断桥→白堤→孤山，下午 3-5 点光最好，人少
午餐：外婆家湖滨店，西湖醋鱼必点，人均 80
住宿：湖畔精品酒店，450/晚，位置绝佳
----
【笔记2】杭州小众咖啡地图
南山路 XX 咖啡馆，出片圣地，一杯 45
灵隐寺附近素斋，需要预约
..."></textarea>

      <div class="mt-4 flex flex-wrap items-center gap-3">
        <button id="btn-load-sample" class="btn-ghost text-sm">📎 用示例数据</button>
        <button id="btn-parse" class="btn-primary ml-auto">✨ AI 解析笔记</button>
      </div>

      ${!isAiReady() ? `
      <div class="mt-4 flex items-center gap-2 rounded-lg bg-brand-50 p-3 text-xs text-brand-800">
        <span>⚠️</span>
        <span>当前为演示模式，将返回示例解析结果。<button class="underline font-medium" id="link-settings">配置 API Key</button> 获得真实 AI 抽取。</span>
      </div>` : ''}
    </div>

    <div id="stage-parsing" class="hidden card p-6 mt-4">
      <div class="mb-3 flex items-center gap-2 text-sm text-ink-600">
        <div class="flex gap-1"><span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span></div>
        <span>AI 正在解析笔记内容…</span>
      </div>
      <div class="progress-bar"><div id="parse-progress" style="width:20%"></div></div>
    </div>

    <div id="stage-result" class="hidden mt-4"></div>
  </div>
  `;

  el.querySelector('#link-settings')?.addEventListener('click', openSettingsModal);
  el.querySelector('#btn-load-sample').addEventListener('click', () => {
    el.querySelector('#notes-input').value = SAMPLE_NOTES;
    toast('已填入示例笔记');
  });
  el.querySelector('#btn-parse').addEventListener('click', async () => {
    const text = el.querySelector('#notes-input').value.trim();
    if (text.length < 30) { toast('请先粘贴笔记内容（至少 30 字）'); return; }
    await runParse(el, text);
  });
}

async function runParse(el, text) {
  el.querySelector('#stage-input').classList.add('hidden');
  el.querySelector('#stage-parsing').classList.remove('hidden');
  const bar = el.querySelector('#parse-progress');
  let p = 20;
  const timer = setInterval(() => { p = Math.min(90, p + 6); bar.style.width = p + '%'; }, 350);

  try {
    const { data, demo } = await parseNotes(text);
    clearInterval(timer); bar.style.width = '100%';
    setTimeout(() => renderResult(el, data, text, demo), 300);
  } catch (e) {
    clearInterval(timer);
    toast('解析失败：' + e.message);
    el.querySelector('#stage-input').classList.remove('hidden');
    el.querySelector('#stage-parsing').classList.add('hidden');
  }
}

function renderResult(el, data, rawText, demo) {
  el.querySelector('#stage-parsing').classList.add('hidden');
  const st = el.querySelector('#stage-result');
  st.classList.remove('hidden');

  const dest = data.destination || '目的地';
  const sections = [
    { key: 'spots', label: '🏞 景点', items: data.spots || [] },
    { key: 'restaurants', label: '🍜 餐厅', items: data.restaurants || [] },
    { key: 'hotels', label: '🏨 住宿', items: data.hotels || [] },
    { key: 'transport', label: '🚗 交通', items: data.transport || [] },
    { key: 'tips', label: '💡 贴士', items: data.tips || [] },
  ];

  st.innerHTML = `
    <div class="card p-6">
      <div class="mb-4 flex items-center justify-between">
        <div>
          <div class="text-xs text-ink-400">已识别目的地</div>
          <h2 class="text-xl font-bold">${escapeHtml(dest)}</h2>
        </div>
        ${demo ? '<span class="chip">示例数据</span>' : '<span class="chip active">AI 抽取</span>'}
      </div>
      <div class="space-y-5">
        ${sections.map(s => renderSection(s)).join('')}
      </div>
    </div>

    <div class="card p-6 mt-4">
      <h3 class="mb-3 font-semibold">🎯 补充你的需求</h3>
      <div class="grid gap-3 md:grid-cols-2">
        <div>
          <label class="mb-1 block text-xs text-ink-500">出行日期（可选）</label>
          <input id="f-dates" type="text" placeholder="如 7月15日-7月17日" class="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="mb-1 block text-xs text-ink-500">出行人数</label>
          <input id="f-companions" type="number" min="1" value="2" class="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="mb-1 block text-xs text-ink-500">预算</label>
          <select id="f-budget" class="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm">
            <option>适中</option>
            <option>穷游</option>
            <option>品质优先</option>
          </select>
        </div>
        <div>
          <label class="mb-1 block text-xs text-ink-500">节奏</label>
          <select id="f-pace" class="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm">
            <option>正常</option>
            <option>紧凑</option>
            <option>休闲</option>
          </select>
        </div>
        <div>
          <label class="mb-1 block text-xs text-ink-500">天数</label>
          <input id="f-days" type="number" min="1" max="15" value="3" class="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="mb-1 block text-xs text-ink-500">备注</label>
          <input id="f-extra" type="text" placeholder="如 不吃辣 / 想拍照" class="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm" />
        </div>
      </div>
      <div class="mt-5 flex justify-end gap-2">
        <button id="btn-regen" class="btn-ghost">← 重新粘贴</button>
        <button id="btn-generate" class="btn-primary">🎁 生成行程</button>
      </div>
    </div>

    <div id="gen-progress" class="hidden mt-4 card p-6">
      <div class="mb-3 flex items-center gap-2 text-sm text-ink-600">
        <div class="flex gap-1"><span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span></div>
        <span>AI 正在为你排线组行程…</span>
      </div>
      <div class="progress-bar"><div id="gen-bar" style="width:15%"></div></div>
    </div>
  `;

  // toggle logic - checkbox
  st.querySelectorAll('.pick-item').forEach(cb => {
    cb.addEventListener('change', () => {
      cb.closest('.pick-row').classList.toggle('opacity-50', !cb.checked);
    });
  });

  st.querySelector('#btn-regen').addEventListener('click', () => {
    el.querySelector('#stage-input').classList.remove('hidden');
    st.classList.add('hidden');
  });

  st.querySelector('#btn-generate').addEventListener('click', async () => {
    // collect selected
    const selected = { spots: [], restaurants: [], hotels: [], transport: [], tips: [] };
    st.querySelectorAll('.pick-item').forEach(cb => {
      if (cb.checked) {
        const sec = cb.dataset.section;
        const idx = Number(cb.dataset.idx);
        const item = (data[sec] || [])[idx];
        if (item) selected[sec].push(item);
      }
    });

    const form = {
      dates: st.querySelector('#f-dates').value.trim(),
      companions: Number(st.querySelector('#f-companions').value) || 2,
      budget: st.querySelector('#f-budget').value,
      pace: st.querySelector('#f-pace').value,
      days: Number(st.querySelector('#f-days').value) || 3,
      extra: st.querySelector('#f-extra').value.trim(),
    };

    st.querySelector('#gen-progress').classList.remove('hidden');
    const bar = st.querySelector('#gen-bar');
    let p = 15;
    const timer = setInterval(() => { p = Math.min(88, p + 5); bar.style.width = p + '%'; }, 400);

    try {
      const { data: itinerary } = await generateItinerary({
        destination: dest,
        days: form.days,
        dates: form.dates,
        companions: form.companions,
        budget: form.budget,
        pace: form.pace,
        sourceItems: selected,
        extraNote: form.extra,
      });
      clearInterval(timer); bar.style.width = '100%';

      const tripId = uid('trip');
      const trip = {
        id: tripId,
        title: itinerary.title || `${dest} ${form.days}天行程`,
        destination: itinerary.destination || dest,
        start_date: itinerary.days_plan?.[0]?.date || '',
        end_date: itinerary.days_plan?.slice(-1)?.[0]?.date || '',
        days: itinerary.days || form.days,
        companions: form.companions,
        budget_range: form.budget,
        status: 'draft',
        itinerary,
        todo_list: itinerary.todo_list || [],
        source_notes: rawText.slice(0, 5000),
        created_at: new Date().toISOString(),
      };
      saveTrip(trip);

      // save import record
      saveImport({
        id: uid('imp'),
        trip_id: tripId,
        parsed: data,
        raw: rawText.slice(0, 8000),
        created_at: new Date().toISOString(),
      });

      toast('行程已生成！');
      setTimeout(() => navigate(`/trips/${tripId}`), 400);
    } catch (e) {
      clearInterval(timer);
      toast('生成失败：' + e.message);
    }
  });
}

function renderSection(s) {
  if (!s.items.length) return '';
  return `
    <div>
      <div class="mb-2 flex items-center justify-between text-sm">
        <div class="font-semibold">${s.label} <span class="ml-1 text-ink-400">${s.items.length}</span></div>
        <button class="text-xs text-ink-400 hover:text-ink-900" data-toggle-all="${s.key}">全选/全不选</button>
      </div>
      <div class="grid gap-2 md:grid-cols-2">
        ${s.items.map((it, i) => renderPickItem(s.key, it, i)).join('')}
      </div>
    </div>
  `;
}

function renderPickItem(section, it, idx) {
  const title = it.name || it.content || it.info || '—';
  const sub = [
    it.reason, it.dish, it.avg_price, it.price_range, it.rating, it.tips
  ].filter(Boolean).join(' · ');
  return `
    <label class="pick-row flex items-start gap-2 rounded-lg border border-ink-100 bg-white p-3 cursor-pointer hover:border-brand-300 transition">
      <input type="checkbox" class="pick-item mt-1" data-section="${section}" data-idx="${idx}" checked />
      <div class="flex-1 min-w-0">
        <div class="text-sm font-medium truncate">${escapeHtml(title)}</div>
        ${sub ? `<div class="mt-0.5 text-xs text-ink-500 line-clamp-2">${escapeHtml(sub)}</div>` : ''}
        ${it.source ? `<div class="mt-1 text-[10px] text-ink-400">来源：${escapeHtml(it.source)}</div>` : ''}
      </div>
    </label>
  `;
}

const SAMPLE_NOTES = `【笔记1】杭州三天两夜超全攻略｜西湖+灵隐+运河
day1 到达萧山机场，打车到湖畔酒店约 40 分钟 ¥80
下午 3 点走断桥→白堤→孤山，光线最好，人也少一些
晚餐外婆家（湖滨店）：西湖醋鱼、龙井虾仁必点，人均 80
住宿推荐：西湖畔某精品酒店，¥450/晚，位置绝佳，能看到湖
避坑：不要在断桥附近打车，堵得走不动

【笔记2】杭州小众咖啡地图｜出片圣地合集
南山路的 Metal Hands Coffee，一杯 45，出片率满分
灵隐寺附近有家素斋，需要提前一天电话预约
运河边 tea stand，下午茶 60 一位，很安静

【笔记3】杭州踩雷+避坑！这些别去
- 河坊街人山人海，纪念品都是义乌货
- XX 火锅难吃且贵，人均 150 吃不到肉
- 建议错峰：工作日出行体验完全不同
- 周日下午回程堵车严重，尽量早班机

【笔记4】杭州民宿推荐｜性价比之选
青芝坞的树屋民宿，¥280-380/晚，独立小院，屋主很热情
清晨可以在阳台喝茶，能听到鸟叫
缺点：离西湖有点远，需要打车 15 分钟`;
