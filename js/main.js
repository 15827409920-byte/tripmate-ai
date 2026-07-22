// ========== App bootstrap ==========
import { registerRoute, initRouter } from './router.js';
import { getConfig, saveConfig } from './store.js';
import { openSettingsModal, closeSettingsModal, toast } from './ui.js';

import { renderHome } from './pages/home.js';
import { renderDiscover } from './pages/discover.js';
import { renderAssistant } from './pages/assistant.js';
import { renderTripsList, renderTripDetail } from './pages/trips.js';
import { renderImport } from './pages/import.js';
import { renderCompare } from './pages/compare.js';
import { renderProfile } from './pages/profile.js';
import { renderExpenses } from './pages/expenses.js';

// ---- Routes ----
registerRoute('/', renderHome);
registerRoute('/discover', renderDiscover);
registerRoute('/assistant', renderAssistant);
registerRoute('/trips', renderTripsList);
registerRoute('/trips/:id', renderTripDetail);
registerRoute('/import', renderImport);
registerRoute('/compare', renderCompare);
registerRoute('/profile', renderProfile);
registerRoute('/expenses', renderExpenses);

// ---- Settings modal ----
function setupSettings() {
  const btn = document.getElementById('btn-settings');
  const modal = document.getElementById('settings-modal');
  const providerSel = document.getElementById('cfg-provider');
  const baseInp = document.getElementById('cfg-base');
  const keyInp = document.getElementById('cfg-key');
  const modelInp = document.getElementById('cfg-model');
  const demoSwitch = document.getElementById('cfg-demo');
  const scraperInp = document.getElementById('cfg-scraper');

  const providerDefaults = {
    deepseek: { baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
    zhipu: { baseUrl: 'https://open.bigmodel.cn/api/paas/v4', model: 'glm-4.7-flash' },
    qwen: { baseUrl: 'https://dashscope.aliyun.com/compatible-mode/v1', model: 'qwen-plus' },
    kimi: { baseUrl: 'https://api.moonshot.cn/v1', model: 'moonshot-v1-8k' },
    openrouter: { baseUrl: 'https://openrouter.ai/api/v1', model: 'openai/gpt-4o-mini' },
    openai: { baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
    custom: { baseUrl: '', model: '' },
  };

  // 各服务商的模型预设（切换服务商时动态更新按钮）
  const modelPresets = {
    deepseek: [
      ['deepseek-chat', 'DeepSeek Chat（推荐）'],
      ['deepseek-reasoner', 'DeepSeek R1（推理强）'],
    ],
    zhipu: [
      ['glm-4.7-flash', 'GLM-4.7-Flash（免费）'],
      ['glm-4.6', 'GLM-4.6（性价比）'],
      ['glm-5', 'GLM-5（强）'],
      ['glm-5.2', 'GLM-5.2（旗舰）'],
    ],
    qwen: [
      ['qwen-turbo', 'Qwen Turbo（便宜快）'],
      ['qwen-plus', 'Qwen Plus（均衡）'],
      ['qwen-max', 'Qwen Max（最强）'],
    ],
    kimi: [
      ['moonshot-v1-8k', 'Kimi 8K'],
      ['moonshot-v1-32k', 'Kimi 32K（长文本）'],
      ['moonshot-v1-128k', 'Kimi 128K（超长）'],
    ],
    openrouter: [
      ['openai/gpt-4o-mini', 'GPT-4o mini'],
      ['anthropic/claude-3.5-sonnet', 'Claude 3.5 Sonnet'],
      ['deepseek/deepseek-chat', 'DeepSeek Chat'],
      ['google/gemini-flash-1.5-8b', 'Gemini Flash 8B'],
    ],
    openai: [
      ['gpt-4o-mini', 'GPT-4o mini'],
      ['gpt-4o', 'GPT-4o'],
    ],
    custom: [],
  };

  const keyPlaceholders = {
    zhipu: 'xxxxxxxx.yyyyyyyy（智谱 Key 带一个点）',
    deepseek: 'sk-...', kimi: 'sk-...', openai: 'sk-...',
    openrouter: 'sk-or-v1-...', qwen: 'sk-...', custom: '你的 API Key',
  };
  const presetWrap = document.getElementById('cfg-model-presets');
  const renderPresets = (provider) => {
    if (keyInp) keyInp.placeholder = keyPlaceholders[provider] || '你的 API Key';
    if (!presetWrap) return;
    const list = modelPresets[provider] || [];
    presetWrap.innerHTML = list.map(([m, label]) => `<button class="model-preset chip" data-model="${m}">${label}</button>`).join('');
    presetWrap.querySelectorAll('.model-preset').forEach(b => b.addEventListener('click', () => { modelInp.value = b.dataset.model; }));
  };

  const load = () => {
    const c = getConfig();
    providerSel.value = c.provider;
    baseInp.value = c.baseUrl;
    keyInp.value = c.apiKey;
    modelInp.value = c.model;
    demoSwitch.checked = c.demoMode;
    scraperInp.value = c.scraperUrl || '';
    renderPresets(c.provider);
    refreshStatus();
  };

  btn.addEventListener('click', () => { load(); openSettingsModal(); });

  providerSel.addEventListener('change', () => {
    const d = providerDefaults[providerSel.value];
    if (d) {
      baseInp.value = d.baseUrl;
      modelInp.value = d.model; // 切换服务商时重置为该商默认模型，避免用错模型名
    }
    renderPresets(providerSel.value);
  });

  // 实时状态显示：有效 Key → 绿色"真实 AI"，否则灰色"演示"
  const statusDot = document.getElementById('cfg-status-dot');
  const statusText = document.getElementById('cfg-status-text');
  const refreshStatus = () => {
    const key = keyInp.value.trim().replace(/^["']|["']$/g, '').replace(/\s+/g, '');
    if (key.length > 8) {
      if (statusDot) statusDot.className = 'h-2 w-2 rounded-full bg-green-500';
      if (statusText) statusText.innerHTML = '<b class="text-green-700">已启用真实 AI</b> · 保存后即可对话/生成行程';
    } else {
      if (statusDot) statusDot.className = 'h-2 w-2 rounded-full bg-ink-300';
      if (statusText) statusText.innerHTML = '<span class="text-ink-500">演示模式（未填 Key）· 填入有效 Key 后自动启用真实 AI</span>';
    }
  };
  keyInp.addEventListener('input', refreshStatus);

  document.getElementById('cfg-save').addEventListener('click', () => {
    const key = keyInp.value.trim().replace(/^["']|["']$/g, '').replace(/\s+/g, '');
    const cfg = {
      provider: providerSel.value,
      baseUrl: baseInp.value.trim() || providerDefaults[providerSel.value].baseUrl,
      apiKey: key,
      model: modelInp.value.trim() || providerDefaults[providerSel.value].model,
      demoMode: !(key.length > 8), // 有 Key 自动关演示；无 Key 才演示
      scraperUrl: scraperInp.value.trim(),
    };
    saveConfig(cfg);
    toast('已保存 · ' + (key.length > 8 ? '✅ 真实 AI 已启用' : '演示模式'));
    closeSettingsModal();
  });

  // 测试连接：用当前表单值直接发一个最小请求
  document.getElementById('cfg-test').addEventListener('click', async () => {
    const box = document.getElementById('cfg-test-result');
    const key = keyInp.value.trim().replace(/^["']|["']$/g, '').replace(/\s+/g, '');
    const base = (baseInp.value.trim() || providerDefaults[providerSel.value].baseUrl).replace(/\/+$/, '');
    const model = modelInp.value.trim() || providerDefaults[providerSel.value].model;
    const show = (cls, msg) => { box.className = 'mt-3 rounded-lg px-3 py-2 text-xs ' + cls; box.innerHTML = msg; };
    if (!key) { show('bg-amber-50 text-amber-700', '请先填写 API Key'); return; }
    show('bg-ink-50 text-ink-500', '测试中…（约 5 秒）');
    try {
      const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` };
      if (providerSel.value === 'openrouter') { headers['HTTP-Referer'] = location.origin; headers['X-Title'] = 'TripMate'; }
      const ctrl = new AbortController();
      setTimeout(() => ctrl.abort(), 20000);
      const res = await fetch(`${base}/chat/completions`, {
        method: 'POST', headers, signal: ctrl.signal,
        body: JSON.stringify({ model, messages: [{ role: 'user', content: '说"ok"' }], max_tokens: 5 }),
      });
      const txt = await res.text();
      if (res.ok) {
        show('bg-green-50 text-green-700', `✅ 连接成功！模型 <b>${model}</b> 可用。记得点“保存”。`);
      } else {
        let detail = ''; try { detail = JSON.parse(txt)?.error?.message || ''; } catch (e) { detail = txt.slice(0, 140); }
        let tip = '';
        if (res.status === 401) tip = '→ Key 无效/不完整/账户未激活。重新生成 Key，或先去 openrouter.ai/credits 充 $1 激活账户。';
        else if (res.status === 402 || /credit|balance|insufficient/i.test(detail)) tip = '→ 余额不足，去 openrouter.ai/credits 充值。';
        else if (res.status === 404 || /no endpoints|not found/i.test(detail)) tip = `→ 模型 “${model}” 不存在或已下线，换一个模型（点上方预设）。`;
        else if (res.status === 429) tip = '→ 限流（免费模型常见），换 GPT-4o mini 等付费模型更稳。';
        show('bg-red-50 text-red-700', `❌ 失败 (${res.status})：${detail || '未知'}<br>${tip}`);
      }
    } catch (e) {
      show('bg-red-50 text-red-700', `❌ 请求异常：${e.message}（可能是网络或 Base URL 错误）`);
    }
  });

  document.querySelectorAll('[data-close-modal]').forEach(b => {
    b.addEventListener('click', closeSettingsModal);
  });

  // click overlay to close
  document.getElementById('settings-modal').addEventListener('click', e => {
    if (e.target.id === 'settings-modal') closeSettingsModal();
  });
}

// Mobile menu
function setupMobileMenu() {
  const btn = document.getElementById('btn-mobile-menu');
  const menu = document.getElementById('mobile-menu');
  btn?.addEventListener('click', () => menu.classList.toggle('hidden'));
}

// ---- Boot ----
document.addEventListener('DOMContentLoaded', () => {
  setupSettings();
  setupMobileMenu();
  initRouter();

  // If never opened before, prompt about settings after 3s
  const c = getConfig();
  if (!c.apiKey && !localStorage.getItem('tripmate.dismissed_first_hint')) {
    setTimeout(() => {
      toast('💡 未配置 API Key · 当前为演示模式（点右上角 ⚙︎ 设置可切换真实 AI）', { duration: 4500 });
      localStorage.setItem('tripmate.dismissed_first_hint', '1');
    }, 1400);
  }
});
