// ========== TripMate 抓取后端 HTTP 服务 ==========
// 提供 /api/flights 接口，前端比价页调用它拿真实携程数据。
// 用法：
//   1. 先启动真实 Chrome（带调试端口）：npm run chrome  或见 README
//   2. node index.js   （默认 http://127.0.0.1:8787）

import http from 'http';
import { probe } from './cdp.js';
import { scrapeCtripFlights } from './ctrip.js';

const PORT = process.env.PORT || 8787;

// 简单内存缓存：同一查询 1 小时内返回缓存（方案要求）
const cache = new Map();
const CACHE_TTL = 60 * 60 * 1000;

function cacheKey(q) {
  return `${q.origin}|${q.destination}|${q.date}|${q.returnDate || ''}`;
}

function sendJson(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  // CORS 预检
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    return res.end();
  }

  // 健康检查：确认 Chrome CDP 是否可用
  if (url.pathname === '/api/health') {
    try {
      const v = await probe();
      return sendJson(res, 200, { ok: true, chrome: v.Browser, message: 'CDP 连接正常' });
    } catch (e) {
      return sendJson(res, 200, { ok: false, message: '未检测到调试端口的 Chrome：' + e.message, hint: '请先运行 npm run chrome 启动带 --remote-debugging-port=9222 的 Chrome' });
    }
  }

  // 机票抓取
  if (url.pathname === '/api/flights') {
    const origin = url.searchParams.get('origin');
    const destination = url.searchParams.get('destination');
    const date = url.searchParams.get('date');
    const returnDate = url.searchParams.get('returnDate') || null;

    if (!origin || !destination || !date) {
      return sendJson(res, 400, { error: '缺少参数：origin / destination / date 必填' });
    }

    const q = { origin, destination, date, returnDate };
    const key = cacheKey(q);
    const cached = cache.get(key);
    if (cached && Date.now() - cached.ts < CACHE_TTL) {
      return sendJson(res, 200, { ...cached.data, cached: true, cached_at: new Date(cached.ts).toISOString() });
    }

    try {
      await probe(); // 先确认 Chrome 可用
    } catch (e) {
      return sendJson(res, 503, {
        error: 'Chrome 调试端口不可用',
        detail: e.message,
        hint: '请先运行：npm run chrome，然后在弹出的 Chrome 里登录一次携程账号',
      });
    }

    try {
      console.log(`[flights] 抓取 ${origin}->${destination} ${date}${returnDate ? '_' + returnDate : ''}`);
      const data = await scrapeCtripFlights(q);
      cache.set(key, { ts: Date.now(), data });
      return sendJson(res, 200, { ...data, cached: false });
    } catch (e) {
      console.error('[flights] 抓取失败:', e);
      return sendJson(res, 500, { error: '抓取失败', detail: e.message });
    }
  }

  sendJson(res, 404, { error: 'Not Found', routes: ['/api/health', '/api/flights?origin=&destination=&date=&returnDate='] });
});

server.listen(PORT, () => {
  console.log(`\n🛫 TripMate 抓取后端已启动: http://127.0.0.1:${PORT}`);
  console.log(`   健康检查: http://127.0.0.1:${PORT}/api/health`);
  console.log(`   机票接口: http://127.0.0.1:${PORT}/api/flights?origin=北京&destination=上海&date=2026-08-01\n`);
  probe()
    .then(v => console.log(`✅ 已连接 Chrome: ${v.Browser}`))
    .catch(() => console.log(`⚠️  尚未检测到调试端口 Chrome，请运行: npm run chrome`));
});
