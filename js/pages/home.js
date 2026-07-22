// ========== Home page ==========
import { navigate } from '../router.js';
import { getTrips, getMemory, isAiReady } from '../store.js';
import { CURATED_TRIPS, NOTES } from '../data.js';

export function renderHome(el) {
  const trips = getTrips();
  const mem = getMemory();
  const aiReady = isAiReady();
  el.innerHTML = `
    <section class="relative overflow-hidden rounded-3xl bg-gradient-to-br from-ink-900 via-ink-800 to-ink-900 p-8 md:p-14 text-white">
      <div class="blob" style="background:#ff8a08; width: 320px; height: 320px; top: -60px; right: -60px;"></div>
      <div class="blob" style="background:#0ea5a6; width: 260px; height: 260px; bottom: -80px; left: -40px;"></div>
      <div class="relative">
        <div class="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs backdrop-blur">
          <span class="h-1.5 w-1.5 rounded-full bg-brand-400"></span>
          基于真实种草内容 · AI 一键成行
        </div>
        <h1 class="mt-6 text-4xl md:text-6xl font-black tracking-tight leading-tight">
          把收藏夹里的<span class="text-gradient">笔记</span>，<br class="hidden md:block" />
          变成能走的<span class="text-gradient">行程</span>
        </h1>
        <p class="mt-4 max-w-xl text-ink-300">
          粘贴多篇小红书笔记 → AI 抽取景点/餐厅/避坑贴士 → 结合你的偏好生成结构化行程 → 一键比价机酒 → 出发。
        </p>
        <div class="mt-8 flex flex-wrap gap-3">
          <button data-nav="/import" class="btn-primary">📋 粘贴笔记生成行程</button>
          <button data-nav="/assistant" class="btn-ghost !text-white !bg-white/10 !border-white/20 hover:!bg-white/20">💬 和 AI 对话规划</button>
        </div>
        <div class="mt-8 grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
          ${statCard('已有行程', trips.length)}
          ${statCard('偏好档案', mem.onboarded ? '已建立' : '未建立')}
          ${statCard('AI 模型', aiReady ? '已连接' : '演示模式')}
          ${statCard('数据存储', '本地浏览器')}
        </div>
      </div>
    </section>

    <section class="mt-8 grid gap-4 md:grid-cols-3">
      ${featureCard('📋', '笔记整合行程', '粘贴多篇笔记原文，AI 抽取真实推荐并合成结构化行程；每个点都带来源。', '/import', '试一下 →')}
      ${featureCard('💬', 'AI 对话规划', '像和朋友聊天一样规划：一次收集需求，随时改动行程，记住你的偏好。', '/assistant', '开始对话 →')}
      ${featureCard('✈️', '多平台比价', '一次查询，拿到携程 / 飞猪 / 去哪儿的价格对比，含 AI 出行建议。', '/compare', '去比价 →')}
    </section>

    ${trips.length > 0 ? `
    <section class="mt-8">
      <div class="mb-3 flex items-center justify-between">
        <h2 class="text-lg font-semibold">最近的行程</h2>
        <button data-nav="/trips" class="text-sm text-ink-500 hover:text-ink-900">查看全部 →</button>
      </div>
      <div class="grid gap-4 md:grid-cols-3">
        ${trips.slice(0, 3).map(t => tripCardSmall(t)).join('')}
      </div>
    </section>` : ''}

    <section class="mt-8">
      <div class="mb-3 flex items-center justify-between">
        <h2 class="text-lg font-semibold">🗺 热门行程（已被验证体验）</h2>
        <button data-nav="/discover?tab=trips" class="text-sm text-ink-500 hover:text-ink-900">更多 →</button>
      </div>
      <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        ${CURATED_TRIPS.slice(0, 4).map(curatedMini).join('')}
      </div>
    </section>

    <section class="mt-8">
      <div class="mb-3 flex items-center justify-between">
        <h2 class="text-lg font-semibold">🌱 景点种草（真人笔记）</h2>
        <button data-nav="/discover?tab=notes" class="text-sm text-ink-500 hover:text-ink-900">更多 →</button>
      </div>
      <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        ${NOTES.slice(0, 3).map(noteMini).join('')}
      </div>
    </section>

    <section class="mt-8 card p-6 md:p-8">
      <h2 class="mb-4 text-xl font-bold">3 分钟体验路径</h2>
      <ol class="grid gap-4 md:grid-cols-4">
        ${stepCard(1, '打开设置填 Key', '推荐 OpenRouter，一个 Key 兼容多个模型')}
        ${stepCard(2, '贴 3 篇小红书笔记', '把笔记正文粘贴进笔记导入页')}
        ${stepCard(3, 'AI 抽取并生成行程', '按天排线，标注来源与预算')}
        ${stepCard(4, '一键比价 & 出发', '机票酒店比价，导出/分享行程')}
      </ol>
    </section>
  `;
}

function statCard(label, val) {
  return `<div class="rounded-xl bg-white/10 p-3 backdrop-blur">
    <div class="text-xs text-ink-300">${label}</div>
    <div class="mt-1 text-lg font-semibold">${val}</div>
  </div>`;
}

function featureCard(emoji, title, desc, target, cta) {
  return `<div class="card p-6 group cursor-pointer transition hover:shadow-card" data-nav="${target}">
    <div class="text-3xl">${emoji}</div>
    <h3 class="mt-3 text-lg font-semibold">${title}</h3>
    <p class="mt-1.5 text-sm text-ink-500 leading-relaxed">${desc}</p>
    <div class="mt-4 text-sm font-medium text-brand-600 group-hover:translate-x-1 transition inline-block">${cta}</div>
  </div>`;
}

function stepCard(n, title, desc) {
  return `<li class="rounded-xl bg-ink-50 p-4">
    <div class="text-xs font-mono text-ink-400">STEP ${n}</div>
    <div class="mt-1 text-sm font-semibold">${title}</div>
    <div class="mt-1 text-xs text-ink-500 leading-relaxed">${desc}</div>
  </li>`;
}

function curatedMini(t) {
  return `<div class="card overflow-hidden cursor-pointer group" data-nav="/discover?tab=trips">
    <div class="relative h-24" style="background: linear-gradient(135deg, ${t.cover}, ${t.cover}cc);">
      <div class="absolute bottom-2 left-3 right-3 text-white">
        <div class="text-[10px] opacity-90">${t.dest} · ${t.days}天</div>
        <div class="text-sm font-bold leading-tight line-clamp-1">${t.title}</div>
      </div>
    </div>
    <div class="p-3">
      <div class="text-xs text-ink-500 line-clamp-2 h-8">${t.excerpt}</div>
      <div class="mt-1.5 text-[11px] text-ink-400">❤️ ${t.likes.toLocaleString()} · ⭐ ${t.collects.toLocaleString()}</div>
    </div>
  </div>`;
}

function noteMini(n) {
  const catLabel = { spot: '景点', food: '餐厅', hotel: '酒店', experience: '体验' }[n.category];
  return `<div class="card p-4 cursor-pointer hover:shadow-card transition" data-nav="/discover?tab=notes">
    <div class="text-xs text-ink-400">${catLabel} · ${n.dest}</div>
    <div class="mt-1 font-semibold line-clamp-1">${n.title}</div>
    <div class="mt-1 text-xs text-ink-500 line-clamp-2">${n.body}</div>
    <div class="mt-2 text-[11px] text-ink-400">👤 ${n.author} · ❤️ ${n.likes.toLocaleString()}</div>
  </div>`;
}

function tripCardSmall(t) {
  return `<div class="card p-4 cursor-pointer hover:shadow-card transition" onclick="location.hash='#/trips/${t.id}'">
    <div class="text-xs text-ink-400">${t.destination || ''} · ${t.days || 0}天</div>
    <div class="mt-1 font-semibold truncate">${t.title || '未命名行程'}</div>
    <div class="mt-2 text-xs text-ink-500 line-clamp-2">${(t.itinerary && t.itinerary.summary) || t.summary || ''}</div>
  </div>`;
}
