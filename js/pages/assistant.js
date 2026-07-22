// ========== AI Assistant page ==========
import { chat, chatStream, chatJson, buildSystemPrompt } from '../ai.js';
import { getConversation, saveConversation, clearConversation, getMemory, saveMemory, updateMemory, isAiReady } from '../store.js';
import { md, toast, escapeHtml } from '../ui.js';
import { navigate } from '../router.js';

export function renderAssistant(el) {
  const conv = getConversation('default');
  const mem = getMemory();

  el.innerHTML = `
  <div class="mx-auto grid max-w-6xl gap-4 md:grid-cols-[1fr_320px]">
    <div class="card flex h-[calc(100vh-9rem)] flex-col">
      <div class="flex items-center justify-between border-b border-ink-100 p-4">
        <div>
          <h1 class="font-semibold">💬 旅行助手</h1>
          <div class="text-xs text-ink-500">${isAiReady() ? '已连接 AI · 会记住你的长期偏好' : '离线演示模式 · 部分内置回复'}</div>
        </div>
        <button id="btn-clear" class="rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-xs">清空对话</button>
      </div>
      <div id="chat-log" class="custom-scroll flex-1 space-y-3 overflow-y-auto p-4"></div>
      <div class="border-t border-ink-100 p-3">
        <div class="flex flex-wrap gap-1.5 mb-2">
          <button class="chip quick-input" data-text="我想去杭州玩3天，帮我规划下">🗺 杭州3天规划</button>
          <button class="chip quick-input" data-text="帮我看看下周北京到上海的机票">✈️ 机票比价</button>
          <button class="chip quick-input" data-text="我在成都想找有特色的民宿">🏨 找住宿</button>
          <button class="chip quick-input" data-text="我有几篇笔记，能帮我整合成行程吗">📋 笔记整合</button>
        </div>
        <div class="flex items-end gap-2">
          <textarea id="chat-input" rows="1" placeholder="发送消息…（Shift+Enter 换行）" class="custom-scroll max-h-32 flex-1 resize-none rounded-xl border border-ink-200 bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"></textarea>
          <button id="btn-send" class="btn-primary !py-2.5">发送</button>
        </div>
      </div>
    </div>

    <aside class="space-y-4">
      <div class="card p-4">
        <div class="flex items-center justify-between">
          <h3 class="font-semibold">🎯 我的行程偏好</h3>
          <button data-nav="/profile" class="text-xs text-brand-600">查看/编辑 →</button>
        </div>
        <div id="pref-summary" class="mt-3 space-y-1.5 text-xs text-ink-600">
          ${renderPrefSummary(mem)}
        </div>
        <button id="btn-onboard" class="mt-3 w-full btn-ghost !text-xs !py-2">${mem.onboarded ? '重新填写偏好问卷' : '📝 快速填写偏好问卷'}</button>
      </div>
      <div class="card p-4">
        <h3 class="font-semibold text-sm">⚡ 快捷入口</h3>
        <div class="mt-3 space-y-2">
          <button data-nav="/import" class="w-full rounded-lg bg-ink-50 p-3 text-left text-sm hover:bg-ink-100 transition"><div class="font-medium">📋 粘贴笔记 → 生成行程</div></button>
          <button data-nav="/compare" class="w-full rounded-lg bg-ink-50 p-3 text-left text-sm hover:bg-ink-100 transition"><div class="font-medium">✈️🏨 多平台比价</div></button>
          <button data-nav="/discover?tab=notes" class="w-full rounded-lg bg-ink-50 p-3 text-left text-sm hover:bg-ink-100 transition"><div class="font-medium">🌱 逛景点种草</div></button>
        </div>
      </div>
    </aside>
  </div>

  <!-- Onboard Modal -->
  <div id="onboard-modal" class="fixed inset-0 z-50 hidden items-center justify-center bg-ink-900/40 p-4">
    <div class="w-full max-w-lg rounded-2xl bg-white p-6 shadow-card max-h-[88vh] overflow-auto custom-scroll">
      <h3 class="text-lg font-semibold">了解你的旅行风格</h3>
      <p class="mt-1 text-sm text-ink-500">这些会成为你的长期偏好，AI 每次都会参考。随时可在「我的行程偏好」修改。</p>
      <div class="mt-4 space-y-4 text-sm">
        ${qBlock('1. 你的 MBTI（决定推荐风格）', 'mbti', ['INFP','ENFP','INTJ','ENTJ','ISFJ','ESFJ','ISTP','ESTP','其他/不确定'], mem.profile.mbti)}
        ${qBlock('2. 旅行节奏', 'pace', ['特种兵·一天5+景点','正常·3-4个','休闲·1-2个+发呆'], mem.profile.pace)}
        ${qBlock('3. 起床时段（早起党还是熬夜党）', 'wake_time', ['5:00-7:00','7:00-9:00','9:00-11:00','11:00以后'], mem.profile.wake_time)}
        ${qBlock('4. 睡觉时段', 'sleep_time', ['21:00-22:00','22:00-24:00','24:00-次日2:00','2:00以后'], mem.profile.sleep_time)}
        ${qBlock('5. 喜欢的酒店等级', 'hotel_level', ['经济·青旅/快捷','舒适·三四星','高档·五星','豪华·度假/奢牌'], mem.profile.hotel_level)}
        ${qBlock('6. 最看重（多选）', 'priorities', ['美食','景点','文化体验','购物','放松','摄影'], mem.profile.priorities, true)}
        ${qBlock('7. 预算水位', 'budget_level', ['穷游','适中','品质优先'], mem.profile.budget_level)}
        <div>
          <div class="mb-1 font-medium">8. 忌口 / 限制</div>
          <input id="pref-dietary" class="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm" placeholder="如 不吃辣 / 海鲜过敏（逗号分隔，可留空）" value="${escapeHtml((mem.profile.dietary || []).join(', '))}" />
        </div>
        <div>
          <div class="mb-1 font-medium">9. 其他自定义偏好 / 需求</div>
          <textarea id="pref-custom" rows="2" class="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm" placeholder="如：喜欢小众安静的地方 / 带娃需要亲子设施 / 不爱走回头路（可留空）">${escapeHtml((mem.profile.custom_notes || []).join('\n'))}</textarea>
        </div>
      </div>
      <div class="mt-5 flex justify-end gap-2">
        <button id="onboard-skip" class="btn-ghost">跳过</button>
        <button id="onboard-save" class="btn-primary">保存偏好</button>
      </div>
    </div>
  </div>
  `;

  const log = el.querySelector('#chat-log');
  const input = el.querySelector('#chat-input');
  const btnSend = el.querySelector('#btn-send');

  if (!conv.messages || conv.messages.length === 0) {
    const greet = mem.onboarded
      ? `欢迎回来 👋 我记得你是 **${mem.profile.mbti || ''}**、${mem.profile.pace || ''}、住 **${mem.profile.hotel_level || ''}**。想去哪儿？`
      : `你好！我是 **TripMate** 🧭\n\n可以帮你：\n- 📋 粘贴多篇小红书笔记 → 一键整合行程\n- ✈️ 多平台机酒比价（机票走真实抓取）\n- 🗺 对话式行程规划，越聊越懂你\n\n先告诉我你想去哪玩几天？也可以点右边 **填写偏好问卷** 让我更懂你。`;
    conv.messages = [{ role: 'assistant', content: greet, ts: Date.now() }];
    saveConversation(conv);
  }
  renderMessages(log, conv.messages);

  let sending = false;
  const send = async () => {
    if (sending) return; // 防止重复发送
    const text = input.value.trim();
    if (!text) return;
    sending = true; btnSend.disabled = true;
    input.value = ''; autosize(input);
    conv.messages.push({ role: 'user', content: text, ts: Date.now() });
    saveConversation(conv);
    renderMessages(log, conv.messages);
    const typing = appendTyping(log);
    try {
      const msgs = [
        { role: 'system', content: buildSystemPrompt() },
        ...conv.messages.filter(m => m.role !== 'system').map(m => ({ role: m.role, content: m.content })),
      ];
      // 流式：边生成边显示，消除"等待感"
      let acc = '';
      let bubble = null;
      const { content } = await chatStream(msgs, {
        temperature: 0.7,
        max_tokens: 3000,
        onDelta: (delta) => {
          acc += delta;
          if (!bubble) {
            typing.remove();
            bubble = document.createElement('div');
            bubble.className = 'flex justify-start';
            bubble.innerHTML = '<div class="chat-bubble bubble-ai"></div>';
            log.appendChild(bubble);
          }
          bubble.querySelector('.chat-bubble').innerHTML = md(acc);
          log.scrollTop = log.scrollHeight;
        },
      });
      if (!bubble) typing.remove();
      const finalText = content || acc;
      conv.messages.push({ role: 'assistant', content: finalText, ts: Date.now() });
      saveConversation(conv);
      renderMessages(log, conv.messages);
      extractAndLearn(text).then(changed => {
        if (changed) {
          el.querySelector('#pref-summary').innerHTML = renderPrefSummary(getMemory());
          toast('🧠 已更新你的长期偏好');
        }
      });
    } catch (e) {
      typing.remove();
      conv.messages.push({ role: 'assistant', content: `❌ 出错了：${e.message}`, ts: Date.now() });
      saveConversation(conv);
      renderMessages(log, conv.messages);
    } finally {
      sending = false; btnSend.disabled = false;
    }
  };

  btnSend.addEventListener('click', send);
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
  input.addEventListener('input', () => autosize(input));
  el.querySelectorAll('.quick-input').forEach(b => b.addEventListener('click', () => { input.value = b.dataset.text; input.focus(); autosize(input); }));
  el.querySelector('#btn-clear').addEventListener('click', () => {
    if (confirm('清空当前对话？')) { clearConversation('default'); navigate('/assistant'); }
  });

  // Onboarding modal
  const modal = el.querySelector('#onboard-modal');
  const openModal = () => { modal.classList.remove('hidden'); modal.classList.add('flex'); };
  const closeModal = () => { modal.classList.add('hidden'); modal.classList.remove('flex'); };
  el.querySelector('#btn-onboard').addEventListener('click', openModal);
  if (!mem.onboarded) setTimeout(openModal, 700);

  modal.querySelectorAll('.pref-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const c = chip.parentElement;
      if (c.dataset.multi) chip.classList.toggle('active');
      else { c.querySelectorAll('.pref-chip').forEach(x => x.classList.remove('active')); chip.classList.add('active'); }
    });
  });
  el.querySelector('#onboard-skip').addEventListener('click', closeModal);
  el.querySelector('#onboard-save').addEventListener('click', () => {
    const one = f => modal.querySelector(`[data-field="${f}"] .active`)?.dataset.val || null;
    const many = f => [...modal.querySelectorAll(`[data-field="${f}"] .active`)].map(n => n.dataset.val);
    updateMemory({
      onboarded: true,
      profile: {
        mbti: one('mbti'), pace: one('pace'), wake_time: one('wake_time'),
        sleep_time: one('sleep_time'), hotel_level: one('hotel_level'),
        priorities: many('priorities'), budget_level: one('budget_level'),
        dietary: (modal.querySelector('#pref-dietary').value || '').split(/[,，]/).map(s => s.trim()).filter(Boolean),
        custom_notes: (modal.querySelector('#pref-custom').value || '').split('\n').map(s => s.trim()).filter(Boolean),
      },
    });
    closeModal();
    toast('偏好已保存 ✨');
    el.querySelector('#pref-summary').innerHTML = renderPrefSummary(getMemory());
  });
}

function qBlock(label, field, options, current, multi = false) {
  return `<div>
    <div class="mb-1 font-medium">${label}</div>
    <div class="flex flex-wrap gap-1.5" data-field="${field}" ${multi ? 'data-multi="1"' : ''}>
      ${options.map(v => {
        const active = multi ? (current || []).includes(v) : current === v;
        return `<button class="chip pref-chip ${active ? 'active' : ''}" data-val="${escapeHtml(v)}">${escapeHtml(v)}</button>`;
      }).join('')}
    </div>
  </div>`;
}

function renderPrefSummary(mem) {
  if (!mem.onboarded && (mem.profile.custom_notes || []).length === 0) {
    return `<div class="text-ink-400">尚未填写偏好，AI 会用通用策略推荐。</div>`;
  }
  const p = mem.profile;
  const rows = [
    ['MBTI', p.mbti], ['节奏', p.pace], ['起床', p.wake_time], ['睡觉', p.sleep_time],
    ['酒店', p.hotel_level], ['看重', (p.priorities || []).join('/')], ['预算', p.budget_level],
    ['忌口', (p.dietary || []).join('/')],
  ].filter(r => r[1]);
  let html = rows.map(([k, v]) => `<div class="flex justify-between gap-2"><span class="text-ink-400">${k}</span><span class="text-right">${escapeHtml(v)}</span></div>`).join('');
  if ((p.custom_notes || []).length) html += `<div class="mt-1 border-t border-ink-100 pt-1 text-ink-500">${p.custom_notes.map(escapeHtml).join('；')}</div>`;
  const learnedN = (mem.learned || []).length;
  if (learnedN) html += `<div class="mt-1 text-brand-600">🧠 AI 已学到 ${learnedN} 条偏好</div>`;
  return html || '—';
}

function renderMessages(log, messages) {
  log.innerHTML = messages.map(bubble).join('');
  log.scrollTop = log.scrollHeight;
}
function bubble(m) {
  if (m.role === 'user') return `<div class="flex justify-end"><div class="chat-bubble bubble-user">${escapeHtml(m.content)}</div></div>`;
  return `<div class="flex justify-start"><div class="chat-bubble bubble-ai">${md(m.content)}</div></div>`;
}
function appendTyping(log) {
  const div = document.createElement('div');
  div.className = 'flex justify-start';
  div.innerHTML = `<div class="chat-bubble bubble-ai !py-3"><span class="typing-dot"></span> <span class="typing-dot"></span> <span class="typing-dot"></span></div>`;
  log.appendChild(div); log.scrollTop = log.scrollHeight;
  return div;
}
function autosize(ta) { ta.style.height = 'auto'; ta.style.height = Math.min(128, ta.scrollHeight) + 'px'; }

/**
 * 长期记忆学习：AI 就绪时用 LLM 抽取偏好，否则用规则匹配。
 * 返回是否有更新。
 */
async function extractAndLearn(userText) {
  if (isAiReady()) {
    try {
      const { data } = await chatJson([
        { role: 'system', content: '你是用户旅行偏好抽取器。从用户这句话里抽取可长期记忆的旅行偏好（如口味、节奏、住宿要求、忌口、兴趣等）。没有则返回空数组。' },
        { role: 'user', content: `用户说："${userText}"\n\n返回 JSON：{"prefs":[{"content":"简短偏好描述","confidence":"high|medium|low"}]}\n只有明确的长期偏好才抽取，临时性需求（如"这次想去杭州"）不要抽。` },
      ], { temperature: 0.2, max_tokens: 400, demoData: { prefs: [] } });
      const prefs = (data && data.prefs) || [];
      if (!prefs.length) return false;
      const mem = getMemory();
      const learned = mem.learned || [];
      let changed = false;
      for (const p of prefs) {
        if (p.content && !learned.find(l => l.content === p.content)) {
          learned.push({ content: p.content, confidence: p.confidence || 'medium', evidence: ['对话抽取'], ts: Date.now() });
          changed = true;
        }
      }
      if (changed) updateMemory({ learned });
      return changed;
    } catch (e) { return ruleLearn(userText); }
  }
  return ruleLearn(userText);
}

function ruleLearn(userText) {
  const mem = getMemory();
  const learned = mem.learned || [];
  const rules = [
    { re: /(不吃|忌口|过敏)[^。，,]{0,10}(辣|海鲜|香菜|花生|牛肉|羊肉)/, get: m => `饮食限制：${m[0]}` },
    { re: /(喜欢|偏好|想去)[^。，,]{0,10}(小众|安静|人少)/, get: () => '偏好小众安静地点' },
    { re: /(喜欢|要|想)[^。，,]{0,10}(拍照|出片|摄影)/, get: () => '重视出片/摄影' },
    { re: /(想|喜欢)[^。，,]{0,10}(躺|放松|休闲|发呆)/, get: () => '偏好休闲慢节奏' },
    { re: /(带|有)[^。，,]{0,6}(娃|孩子|小朋友|老人|父母)/, get: () => '常带家人/亲子出行' },
  ];
  let changed = false;
  for (const r of rules) {
    const m = userText.match(r.re);
    if (m) {
      const content = r.get(m);
      if (!learned.find(l => l.content === content)) { learned.push({ content, confidence: 'medium', evidence: ['对话推断'], ts: Date.now() }); changed = true; }
    }
  }
  if (changed) updateMemory({ learned });
  return changed;
}
