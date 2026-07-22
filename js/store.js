// ========== Local Storage Store ==========
const KEYS = {
  CONFIG: 'tripmate.config',
  MEMORY: 'tripmate.memory',
  TRIPS: 'tripmate.trips',
  IMPORTS: 'tripmate.imports',
  CONVERSATIONS: 'tripmate.conversations',
  EXPENSES: 'tripmate.expenses',
};

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (e) {
    return fallback;
  }
}
function write(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (e) {
    console.error('storage write failed', e);
  }
}

// ---- Config ----
export function getConfig() {
  return read(KEYS.CONFIG, {
    provider: 'zhipu',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    apiKey: '',
    model: 'glm-4.7-flash',
    demoMode: true,
    scraperUrl: 'http://127.0.0.1:8787', // 本地抓取后端；为空则不使用
  });
}
export function saveConfig(cfg) {
  write(KEYS.CONFIG, cfg);
}
export function isAiReady() {
  const c = getConfig();
  // 只要填了有效 Key 就用真实 AI；demoMode 仅在"没填 Key"时作为演示开关，
  // 不再因为这个开关没关而把已配置 Key 的用户挡在演示模式外。
  return !!(c.apiKey && c.apiKey.trim().length > 8);
}

// ---- Memory ----
export function getMemory() {
  return read(KEYS.MEMORY, {
    profile: {
      mbti: null,             // 如 INFP
      pace: null,            // 特种兵 / 正常 / 休闲
      wake_time: null,       // 起床时段 如 "7:00-8:00"
      sleep_time: null,      // 睡觉时段 如 "23:00-24:00"
      hotel_level: null,     // 经济 / 舒适 / 高档 / 豪华
      priorities: [],        // 美食/景点/文化/购物/放松/摄影
      dietary: [],           // 忌口
      budget_level: null,    // 穷游/适中/品质优先
      companions_usual: null,
      custom_notes: [],      // 自定义偏好/需求（自由文本数组）
    },
    learned: [],             // AI 从对话/收藏中学到的（含 content/confidence/evidence/ts）
    collected_notes: [],     // 收藏的种草笔记 id
    travel_history: [],
    onboarded: false,
    updated_at: null,
  });
}
export function saveMemory(m) {
  m.updated_at = new Date().toISOString();
  write(KEYS.MEMORY, m);
}
export function updateMemory(patch) {
  const m = getMemory();
  const merged = { ...m, ...patch, profile: { ...m.profile, ...(patch.profile || {}) } };
  saveMemory(merged);
  return merged;
}

// ---- Trips ----
export function getTrips() {
  return read(KEYS.TRIPS, []);
}
export function getTrip(id) {
  return getTrips().find(t => t.id === id);
}
export function saveTrip(trip) {
  const trips = getTrips();
  const idx = trips.findIndex(t => t.id === trip.id);
  trip.updated_at = new Date().toISOString();
  if (idx >= 0) trips[idx] = trip; else trips.unshift(trip);
  write(KEYS.TRIPS, trips);
  return trip;
}
export function deleteTrip(id) {
  write(KEYS.TRIPS, getTrips().filter(t => t.id !== id));
}

// ---- Imports ----
export function getImports() { return read(KEYS.IMPORTS, []); }
export function saveImport(rec) {
  const list = getImports();
  const idx = list.findIndex(x => x.id === rec.id);
  if (idx >= 0) list[idx] = rec; else list.unshift(rec);
  write(KEYS.IMPORTS, list);
  return rec;
}

// ---- Conversations ----
export function getConversation(id = 'default') {
  const all = read(KEYS.CONVERSATIONS, {});
  return all[id] || { id, messages: [] };
}
export function saveConversation(conv) {
  const all = read(KEYS.CONVERSATIONS, {});
  all[conv.id] = conv;
  write(KEYS.CONVERSATIONS, all);
}
export function clearConversation(id = 'default') {
  const all = read(KEYS.CONVERSATIONS, {});
  delete all[id];
  write(KEYS.CONVERSATIONS, all);
}

// ---- Utils ----
export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}
