// ========== AI Service (OpenRouter / OpenAI compatible) ==========
import { getConfig, isAiReady, getMemory } from './store.js';
import { demoReply, demoParseNotes, demoItinerary, demoFlights, demoHotels } from './demo.js';

// 把 HTTP 错误翻译成可操作的中文建议
function friendlyError(status, rawText, cfg) {
  let detail = '';
  try { detail = JSON.parse(rawText)?.error?.message || ''; } catch (e) { detail = (rawText || '').slice(0, 120); }
  const isOR = cfg.provider === 'openrouter';
  const pages = {
    deepseek: { key: 'platform.deepseek.com（API keys）', topup: 'platform.deepseek.com（充值，支持支付宝）' },
    zhipu: { key: 'open.bigmodel.cn（API keys）', topup: 'open.bigmodel.cn（财务充值，支付宝）' },
    qwen: { key: 'dashscope 控制台（API-KEY）', topup: '阿里云百炼控制台开通/充值' },
    kimi: { key: 'platform.moonshot.cn（API keys）', topup: 'platform.moonshot.cn（充值，支付宝）' },
    openrouter: { key: 'openrouter.ai/keys', topup: 'openrouter.ai/credits（需境外卡）' },
    openai: { key: 'platform.openai.com', topup: 'platform.openai.com' },
    custom: { key: '服务商后台', topup: '服务商后台' },
  };
  const pg = pages[cfg.provider] || pages.custom;
  const keyFmt = {
    zhipu: 'xxxxxxxx.yyyyyyyy 形式（带一个点，整串都是 Key）',
    deepseek: 'sk- 开头', kimi: 'sk- 开头', openai: 'sk- 开头',
    openrouter: 'sk-or-v1- 开头', qwen: 'sk- 开头', custom: '',
  }[cfg.provider] || '';
  if (status === 401) {
    return `API Key 无效或未被识别（401）。请检查：
1. Key 是否完整复制${keyFmt ? '（' + keyFmt + '）' : ''}，首尾无空格；
2. 到 ${pg.key} 确认 Key 未被删除/重置，可重新生成一个再粘贴；
3. 服务商与 Base URL 是否匹配（当前 ${cfg.baseUrl}）。
原始信息：${detail || 'User not found'}`;
  }
  if (status === 402 || /insufficient|credit|balance|quota|arrears|欠费/i.test(detail)) {
    return `账户余额不足（${status}）。去 ${pg.topup} 充值即可。\n原始信息：${detail}`;
  }
  if (status === 403) return `无权限访问该模型（403）。可能该模型需要额外授权或不对你的账户开放。换个模型试试。\n原始信息：${detail}`;
  if (status === 404) return `模型或接口地址不存在（404）。请检查模型名 “${cfg.model}” 与 Base URL “${cfg.baseUrl}” 是否正确。\n原始信息：${detail}`;
  if (status === 429) return `请求过于频繁或达到速率限制（429）。稍等片刻再试，或换模型。\n原始信息：${detail}`;
  if (status >= 500) return `服务商暂时故障（${status}）。稍后重试或换个模型。\n原始信息：${detail}`;
  return `AI 请求失败 (${status})：${detail || rawText.slice(0, 160)}`;
}

/**
 * Call chat completion (non-streaming for simplicity).
 * Returns { content, raw }.
 */
export async function chat(messages, opts = {}) {
  const cfg = getConfig();
  if (!isAiReady()) {
    // demo fallback
    await sleep(400 + Math.random() * 400);
    const lastUser = [...messages].reverse().find(m => m.role === 'user')?.content || '';
    return { content: demoReply(lastUser, messages), raw: null, demo: true };
  }

  // 清洗 Key：去掉首尾空格、意外的引号、换行（复制时最容易带上）
  const cleanKey = String(cfg.apiKey || '').trim().replace(/^["']|["']$/g, '').replace(/\s+/g, '');
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${cleanKey}`,
  };
  if (cfg.provider === 'openrouter') {
    headers['HTTP-Referer'] = location.origin;
    headers['X-Title'] = 'TripMate';
  }

  const body = {
    model: cfg.model,
    messages,
    temperature: opts.temperature ?? 0.7,
    max_tokens: opts.max_tokens ?? 4000, // 调大，减少截断
    ...(opts.response_format ? { response_format: opts.response_format } : {}),
  };

  const url = `${cfg.baseUrl.replace(/\/+$/, '')}/chat/completions`;

  // 带超时 + 自动重试（对网络错误和 5xx/429 重试）
  const maxRetries = opts.retries ?? 2;
  let lastErr;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const ctrl = new AbortController();
    const timeoutMs = opts.timeout ?? 90000;
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), signal: ctrl.signal });
      clearTimeout(timer);
      if (!res.ok) {
        const txt = await res.text();
        // 5xx / 429 可重试
        if ((res.status >= 500 || res.status === 429) && attempt < maxRetries) {
          lastErr = new Error(friendlyError(res.status, txt, cfg));
          await sleep(800 * (attempt + 1));
          continue;
        }
        throw new Error(friendlyError(res.status, txt, cfg));
      }
      const data = await res.json();
      const content = data.choices?.[0]?.message?.content || '';
      const finish = data.choices?.[0]?.finish_reason;
      return { content, raw: data, demo: false, truncated: finish === 'length' };
    } catch (e) {
      clearTimeout(timer);
      if (e.name === 'AbortError') {
        lastErr = new Error(`请求超时（${(opts.timeout ?? 90000) / 1000}秒）。模型响应慢或网络不稳，请重试，或换更快的模型（如 GLM-4.7-Flash）。`);
      } else {
        lastErr = e;
      }
      // 网络类错误重试
      if (attempt < maxRetries && (e.name === 'AbortError' || /fetch|network|Failed/i.test(e.message))) {
        await sleep(800 * (attempt + 1));
        continue;
      }
      throw lastErr;
    }
  }
  throw lastErr;
}

/**
 * 流式对话：边生成边通过 onDelta(text) 回调返回，大幅改善"等待感"。
 * 返回完整文本。失败时回退到非流式 chat()。
 */
export async function chatStream(messages, { onDelta, ...opts } = {}) {
  const cfg = getConfig();
  if (!isAiReady()) {
    await sleep(300);
    const lastUser = [...messages].reverse().find(m => m.role === 'user')?.content || '';
    const text = demoReply(lastUser, messages);
    // 模拟流式
    if (onDelta) for (const ch of text) { onDelta(ch); await sleep(6); }
    return { content: text, demo: true };
  }

  const cleanKey = String(cfg.apiKey || '').trim().replace(/^["']|["']$/g, '').replace(/\s+/g, '');
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${cleanKey}` };
  if (cfg.provider === 'openrouter') { headers['HTTP-Referer'] = location.origin; headers['X-Title'] = 'TripMate'; }

  const body = {
    model: cfg.model,
    messages,
    temperature: opts.temperature ?? 0.7,
    max_tokens: opts.max_tokens ?? 4000,
    stream: true,
  };
  const url = `${cfg.baseUrl.replace(/\/+$/, '')}/chat/completions`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), opts.timeout ?? 120000);

  try {
    const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), signal: ctrl.signal });
    if (!res.ok || !res.body) {
      clearTimeout(timer);
      const txt = await res.text().catch(() => '');
      // 流式失败 → 回退非流式
      if (!res.ok) throw new Error(friendlyError(res.status, txt, cfg));
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let full = '';
    let buf = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const lines = buf.split('\n');
      buf = lines.pop() || '';
      for (const line of lines) {
        const t = line.trim();
        if (!t || !t.startsWith('data:')) continue;
        const payload = t.slice(5).trim();
        if (payload === '[DONE]') continue;
        try {
          const json = JSON.parse(payload);
          const delta = json.choices?.[0]?.delta?.content || '';
          if (delta) { full += delta; onDelta && onDelta(delta); }
        } catch (e) { /* 忽略不完整行 */ }
      }
    }
    clearTimeout(timer);
    return { content: full, demo: false };
  } catch (e) {
    clearTimeout(timer);
    if (e.name === 'AbortError') throw new Error('请求超时。请重试或换更快的模型（GLM-4.7-Flash）。');
    // 流式失败，回退非流式
    const r = await chat(messages, opts);
    if (onDelta && r.content) onDelta(r.content);
    return r;
  }
}

/**
 * Ask for structured JSON.
 * Uses response_format when available, falls back to prompt.
 */
export async function chatJson(messages, opts = {}) {
  const withInstr = [...messages];
  // ensure final user message says to return JSON only
  withInstr.push({
    role: 'system',
    content: '你必须只输出合法的 JSON（不带 markdown 代码块围栏），不要输出任何解释文字。保持 JSON 紧凑完整，务必闭合所有括号。',
  });
  const { content, demo, truncated } = await chat(withInstr, {
    ...opts,
    max_tokens: opts.max_tokens ?? 6000, // JSON 生成给足 token，避免截断
    response_format: { type: 'json_object' },
  });
  if (demo) return { data: opts.demoData || {}, demo: true };
  const parsed = extractJson(content);
  // 解析失败且有兜底数据 → 用兜底（避免整个功能崩）
  if ((!parsed || parsed._raw) && opts.demoData) {
    return { data: opts.demoData, demo: false, fallback: true, truncated };
  }
  return { data: parsed, demo: false, raw: content, truncated };
}

function extractJson(text) {
  if (!text) return {};
  // strip code fences
  const cleaned = text.replace(/^```json\s*/i, '').replace(/^```\s*/, '').replace(/```\s*$/, '').trim();
  try { return JSON.parse(cleaned); } catch (e) {}
  // try to find first {...}
  const m = cleaned.match(/\{[\s\S]*\}/);
  if (m) { try { return JSON.parse(m[0]); } catch (e) {} }
  // 尝试修复被截断的 JSON：补齐未闭合的括号/引号
  const repaired = tryRepairJson(cleaned);
  if (repaired) return repaired;
  return { _raw: text };
}

// 修复被 max_tokens 截断的 JSON：截到最后一个完整结构并补齐括号
function tryRepairJson(s) {
  let str = s.indexOf('{') >= 0 ? s.slice(s.indexOf('{')) : s;
  // 去掉尾部不完整的片段（最后一个逗号之后）
  // 统计需要补齐的括号
  let inStr = false, esc = false, depthObj = 0, depthArr = 0;
  let lastSafe = -1;
  for (let i = 0; i < str.length; i++) {
    const c = str[i];
    if (esc) { esc = false; continue; }
    if (c === '\\') { esc = true; continue; }
    if (c === '"') { inStr = !inStr; continue; }
    if (inStr) continue;
    if (c === '{') depthObj++;
    else if (c === '}') depthObj--;
    else if (c === '[') depthArr++;
    else if (c === ']') depthArr--;
    // 记录一个"安全截断点"：完整键值对结束
    if ((c === '}' || c === ']') && depthObj >= 0 && depthArr >= 0) lastSafe = i;
  }
  // 若在字符串中间被截断，回退到 lastSafe
  let core = inStr && lastSafe > 0 ? str.slice(0, lastSafe + 1) : str;
  // 重新计算需补齐的括号
  inStr = false; esc = false; depthObj = 0; depthArr = 0;
  for (let i = 0; i < core.length; i++) {
    const c = core[i];
    if (esc) { esc = false; continue; }
    if (c === '\\') { esc = true; continue; }
    if (c === '"') { inStr = !inStr; continue; }
    if (inStr) continue;
    if (c === '{') depthObj++; else if (c === '}') depthObj--;
    else if (c === '[') depthArr++; else if (c === ']') depthArr--;
  }
  // 去掉可能的尾逗号
  core = core.replace(/,\s*$/, '');
  let fixed = core + ']'.repeat(Math.max(0, depthArr)) + '}'.repeat(Math.max(0, depthObj));
  try { return JSON.parse(fixed); } catch (e) { return null; }
}

// ---- High-level helpers ----
export function buildSystemPrompt(extra = '') {
  const mem = getMemory();
  const profileStr = JSON.stringify(mem.profile);
  const learnedStr = (mem.learned || []).map(l => `- ${l.content}`).join('\n');
  const historyStr = (mem.travel_history || []).slice(0, 5).map(h => `- ${h.destination} (${h.dates}) ${h.highlights ? '喜欢: ' + h.highlights : ''}`).join('\n');
  return `你是 TripMate，一个专业、温暖、简洁的中文 AI 旅行助手。

核心原则：
1. 基于真实信息推荐，不编造不存在的地点、餐厅、酒店。
2. 追问不超过 3 轮——尽量一次性收集需要的信息。
3. 如果用户提供了收藏的笔记内容，优先基于笔记推荐。
4. 结合用户的长期偏好画像做个性化推荐。
5. 对话风格：简洁实用 + 适度温暖，不啰嗦、不空话。
6. 输出使用 Markdown（列表、加粗、emoji 适度），让内容易读。

用户画像 (profile)：
${profileStr}

AI 学到的偏好：
${learnedStr || '(暂无)'}

用户旅行历史：
${historyStr || '(暂无)'}

${extra}`;
}

export async function parseNotes(rawNotesText) {
  // rawNotesText: string with multiple pasted notes concatenated
  const messages = [
    { role: 'system', content: '你是一个旅行笔记信息抽取器。将用户提供的多篇（可能是小红书）笔记原文抽取为结构化 JSON。' },
    { role: 'user', content: `以下是若干篇旅行笔记原文（或摘要/链接说明），请抽取并合并为一个 JSON 对象，字段如下：
{
  "destination": "目的地推断",
  "spots": [{"name":"","reason":"","tips":"","source":"笔记标题或序号"}],
  "restaurants": [{"name":"","dish":"","avg_price":"","source":""}],
  "hotels": [{"name":"","price_range":"","rating":"","source":""}],
  "transport": [{"info":"","source":""}],
  "tips": [{"content":"","source":""}]
}
去重相同项，同一项聚合多个来源。仅输出 JSON。

笔记内容：
${rawNotesText}` },
  ];
  return await chatJson(messages, {
    temperature: 0.3,
    max_tokens: 2500,
    demoData: demoParseNotes(rawNotesText),
  });
}

export async function generateItinerary({ destination, days, dates, companions, budget, pace, sourceItems, extraNote }) {
  const memory = getMemory();
  const messages = [
    { role: 'system', content: buildSystemPrompt('请以严格的 JSON 输出行程。') },
    { role: 'user', content: `基于以下信息，为用户生成一份结构化行程 JSON：

目的地：${destination}
出行日期：${dates || '未定'}
天数：${days}
出行人数：${companions || 1}
预算范围：${budget || '未指定'}
节奏偏好：${pace || '正常'}
额外要求：${extraNote || '无'}

可用素材（来自用户上传的笔记，请优先安排）：
${JSON.stringify(sourceItems || {}, null, 2)}

请输出 JSON：
{
  "title": "行程标题",
  "destination": "",
  "days": ${days},
  "budget_per_person": 数字或估算,
  "summary": "一段话总结",
  "todo_list": [{"content":"","done":false}],
  "budget_breakdown": {"transport":0,"accommodation":0,"food":0,"tickets":0,"other":0},
  "days_plan": [
    {
      "day": 1,
      "date": "",
      "theme": "",
      "items": [
        {"time":"10:00","type":"transport|hotel|meal|spot|activity","title":"","desc":"","location":"","duration":"","cost":"","source":"","tips":""}
      ]
    }
  ]
}
只输出 JSON，不要 markdown 代码块。` },
  ];
  return await chatJson(messages, {
    temperature: 0.65,
    max_tokens: 3200,
    demoData: demoItinerary({ destination, days, dates, companions, budget, pace, sourceItems }),
  });
}

/**
 * 尝试从本地抓取后端拿真实携程数据。
 * 返回 null 表示后端不可用/无数据，调用方回退到 AI/示例。
 */
export async function tryRealFlights({ origin, destination, date, returnDate }) {
  const cfg = getConfig();
  if (!cfg.scraperUrl) return null;
  try {
    const params = new URLSearchParams({ origin, destination, date });
    if (returnDate) params.set('returnDate', returnDate);
    // 抓取较慢，给足超时
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 160000);
    const res = await fetch(`${cfg.scraperUrl.replace(/\/+$/, '')}/api/flights?${params}`, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || !Array.isArray(data.flights) || data.flights.length === 0) return null;
    // 归一化为前端 UI 需要的结构
    const flights = data.flights.map(f => ({
      flight_no: f.flight_no,
      airline: f.airline === '未抓取' ? '' : f.airline,
      aircraft: f.aircraft === '未抓取' ? '' : f.aircraft,
      depart: f.depart,
      arrive: f.arrive,
      duration: f.duration === '未抓取' ? '' : f.duration,
      stops: f.type || '直飞',
      prices: { ctrip: f.economy },
      min_price: f.economy,
      economy: f.economy,
      business: f.business,
      upgrade_diff: f.upgrade_diff,
    }));
    return {
      query: data.query,
      flights,
      real: true,
      snapshots: data.snapshots,
      suggestion: `以上为携程实时抓取的真实航班（${flights.length} 班）· ${data.cached ? '缓存' : '刚抓取'}。价格为观测值，实际以携程为准。`,
    };
  } catch (e) {
    console.warn('真实抓取失败，回退：', e.message);
    return null;
  }
}

export async function searchFlights({ origin, destination, date, flexible, returnDate }) {
  const cfg = getConfig();
  // 1) 优先真实抓取后端
  const real = await tryRealFlights({ origin, destination, date, returnDate });
  if (real) return { data: real, demo: false, real: true };

  // 2) 无后端 → AI 未就绪则用示例
  if (!isAiReady()) {
    await sleep(700);
    return { data: demoFlights({ origin, destination, date }), demo: true };
  }
  const messages = [
    { role: 'system', content: '你是航班信息生成器。基于常识与公开数据，为用户产生一份"合理估算"的航班比价示例（不代表真实实时价格，仅用于产品演示）。返回 JSON。' },
    { role: 'user', content: `请为下述查询生成一份含 6-8 个航班的对比数据（不同时间段、不同航司），并给出建议：
出发：${origin}
到达：${destination}
日期：${date}
灵活±3天：${flexible ? '是' : '否'}

返回 JSON：
{
  "query": {"origin":"","destination":"","date":""},
  "flights": [
    {
      "flight_no":"CA1234",
      "airline":"国航",
      "aircraft":"A320",
      "depart":"08:00","arrive":"10:30","duration":"2h30m",
      "stops":"直飞",
      "prices":{"ctrip":580,"fliggy":595,"qunar":570},
      "min_price": 570
    }
  ],
  "suggestion":"AI 一句话建议"
}
只输出 JSON。` },
  ];
  return await chatJson(messages, {
    temperature: 0.4,
    max_tokens: 1800,
    demoData: demoFlights({ origin, destination, date }),
  });
}

export async function searchHotels({ destination, checkin, checkout, budget }) {
  const cfg = getConfig();
  if (!isAiReady()) {
    await sleep(700);
    return { data: demoHotels({ destination, checkin, checkout }), demo: true };
  }
  const messages = [
    { role: 'system', content: '你是酒店信息生成器。基于常识生成一份"合理估算"的酒店比价示例用于产品演示。返回 JSON。' },
    { role: 'user', content: `为下述查询生成 6 个酒店对比：
目的地：${destination}
入住：${checkin}
退房：${checkout}
预算：${budget || '不限'}

返回 JSON：
{
  "query": {},
  "hotels": [
    {"name":"","stars":4,"area":"","score":4.6,
     "prices":{"ctrip":450,"fliggy":430,"meituan":460},
     "min_price":430,
     "features":["近西湖","含早"]
    }
  ]
}
只输出 JSON。` },
  ];
  return await chatJson(messages, {
    temperature: 0.4,
    max_tokens: 1800,
    demoData: demoHotels({ destination, checkin, checkout }),
  });
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
