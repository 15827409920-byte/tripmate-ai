// ========== 携程航班抓取 + 解析 ==========
// 严格遵循用户方案的要点：
//  - URL 格式：oneway-<出发码>-<到达码>?depdate=YYYY-MM-DD&cabin=<舱位>
//  - 舱位两遍查询：y_s(经济+超经) 与 c_f(公务+头等)，按航班号合并
//  - 加载后耐心等，直接读 document.body.innerText（别信计数器）
//  - 绝不臆造：读不到就标"未抓取"
//  - 价格是带时间戳的观测值

import { CdpSession, sleep } from './cdp.js';

// 常见城市中文名 → IATA 三字码
const CITY_CODES = {
  '北京': 'bjs', '上海': 'sha', '广州': 'can', '深圳': 'szx', '成都': 'ctu',
  '重庆': 'ckg', '杭州': 'hgh', '南京': 'nkg', '西安': 'sia', '武汉': 'wuh',
  '昆明': 'kmg', '大理': 'dlu', '丽江': 'ljg', '三亚': 'syx', '厦门': 'xmn',
  '青岛': 'tao', '长沙': 'csx', '郑州': 'cgo', '天津': 'tsn', '沈阳': 'she',
  '哈尔滨': 'hrb', '乌鲁木齐': 'urc', '拉萨': 'lxa', '贵阳': 'kwe', '南宁': 'nng',
  '香港': 'hkg', '澳门': 'mfm', '台北': 'tpe',
  '东京': 'tyo', '大阪': 'osa', '首尔': 'sel', '曼谷': 'bkk', '新加坡': 'sin',
  '法兰克福': 'fra', '慕尼黑': 'muc', '巴黎': 'par', '伦敦': 'lon', '纽约': 'nyc',
};

export function toCityCode(name) {
  if (!name) return '';
  const trimmed = name.trim();
  // 已经是三字码
  if (/^[a-zA-Z]{3}$/.test(trimmed)) return trimmed.toLowerCase();
  return CITY_CODES[trimmed] || trimmed.toLowerCase();
}

function buildUrl({ originCode, destCode, date, returnDate, cabin }) {
  const adultParams = 'adult=1&child=0&infant=0';
  if (returnDate) {
    return `https://flights.ctrip.com/online/list/round-${originCode}-${destCode}?depdate=${date}_${returnDate}&cabin=${cabin}&${adultParams}`;
  }
  return `https://flights.ctrip.com/online/list/oneway-${originCode}-${destCode}?depdate=${date}&cabin=${cabin}&${adultParams}`;
}

/**
 * 抓取一条航线（单遍舱位）。返回原始 innerText + 解析后的航班行。
 * 携程列表是流式 + 虚拟滚动，需边等边滚动累积。
 */
async function scrapeOnce(session, params, cabin, waitMs) {
  const url = buildUrl({ ...params, cabin });
  await session.navigate(url, { blankFirst: true });

  const step = 5000;
  let waited = 0;
  let bestText = '';
  let stableCount = 0;
  while (waited < waitMs) {
    await sleep(step);
    waited += step;
    // 滚到底触发虚拟滚动加载更多航班
    await session.eval('window.scrollTo(0, document.body.scrollHeight)').catch(() => {});
    // 直接读全文判断，别信计数器
    const text = await session.innerText().catch(() => '');
    if (text.length > bestText.length) bestText = text;
    // 已有航班数据（真实结构：航班号+机型+时间+¥价格）
    const hasData = text.length > 2500 && /折|经济舱|¥\d/.test(text) && /\d{1,2}:\d{2}/.test(text);
    if (hasData) {
      // 文本长度趋于稳定则认为加载完成
      if (Math.abs(text.length - bestText.length) < 50) stableCount++;
      else stableCount = 0;
      if (stableCount >= 2) break;
    }
  }
  const snapshot = new Date().toISOString();
  const flights = parseFlightList(bestText, cabin);
  return { url, cabin, snapshot, rawText: bestText, flights };
}

/**
 * 解析携程列表页纯文本 → 航班行数组。
 * 真实结构（观测）：
 *   [航司名]              <- 可能在上一条末尾
 *   HO1258 空客321(中)    <- 航班号 + 机型
 *   11:40                 <- 起飞
 *   13:55                 <- 到达
 *   ¥550起                <- 价格
 *   经济舱3.1折            <- 舱位/折扣
 * 解析不到的字段标"未抓取"（不臆造）。
 */
function parseFlightList(text, cabin) {
  if (!text) return [];
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);

  const flightNoRe = /^([A-Z0-9]{2}\d{3,4})\s+(.*)$/; // "HO1258 空客321(中)"
  const timeRe = /^(\d{1,2}:\d{2})$/;
  const priceRe = /[¥￥]\s?(\d{3,6})\s*起?/;
  const airlineRe = /(中国国航|国航|东方航空|东航|南方航空|南航|海南航空|新海航|海航|厦门航空|厦航|四川航空|川航|深圳航空|深航|山东航空|山航|吉祥航空|春秋航空|华夏航空|上海航空|首都航空|祥鹏航空|幸福航空|汉莎|国泰|全日空|新航|卡塔尔|阿联酋|土耳其航空|土航)/;

  const flights = [];
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(flightNoRe);
    if (!m) continue;
    const flight_no = m[1];
    const aircraft = (m[2] || '').replace(/共享$/, '').trim() || '未抓取';
    // 向后窗口找 起飞/到达/价格/舱位
    const win = lines.slice(i + 1, i + 8);
    const times = win.filter(l => timeRe.test(l)).slice(0, 2);
    const priceLine = win.find(l => priceRe.test(l));
    const cabinLine = win.find(l => /舱|折/.test(l));
    if (times.length < 2 || !priceLine) continue;
    // 航司：向前找最近的航司名
    let airline = '未抓取';
    for (let j = i; j >= Math.max(0, i - 3); j--) {
      const a = lines[j].match(airlineRe);
      if (a) { airline = a[1]; break; }
    }
    const price = Number(priceLine.match(priceRe)[1]);
    flights.push({
      depart: times[0].match(timeRe)[1],
      arrive: times[1].match(timeRe)[1],
      flight_no,
      airline,
      aircraft,
      stops: /转|中转/.test(win.join(' ')) ? '中转' : '直飞',
      cabin_group: cabin,
      cabin_label: cabinLine || '',
      price,
    });
  }
  // 去重（同航班号取最低价）
  const byNo = new Map();
  for (const f of flights) {
    const ex = byNo.get(f.flight_no);
    if (!ex || f.price < ex.price) byNo.set(f.flight_no, f);
  }
  return [...byNo.values()];
}

/**
 * 合并两遍舱位结果：按航班号对齐 y_s(经济/超经) 与 c_f(商务/头等)。
 */
function mergeTwoPasses(ysFlights, cfFlights) {
  const byKey = new Map();
  const keyOf = f => (f.flight_no && f.flight_no !== '未抓取') ? f.flight_no : `${f.airline}_${f.depart}`;

  for (const f of ysFlights) {
    const k = keyOf(f);
    if (!byKey.has(k)) byKey.set(k, baseRow(f));
    byKey.get(k).economy = f.price; // 经济组最低价（y_s 里最低通常是经济）
  }
  for (const f of cfFlights) {
    const k = keyOf(f);
    if (!byKey.has(k)) byKey.set(k, baseRow(f));
    byKey.get(k).business = f.price; // 公务/头等组
  }
  const rows = [...byKey.values()];
  rows.sort((a, b) => (a.economy || Infinity) - (b.economy || Infinity));
  return rows;
}

function baseRow(f) {
  return {
    type: f.stops === '中转' ? '中转' : '直飞',
    airline: f.airline,
    flight_no: f.flight_no,
    aircraft: f.aircraft,
    depart: f.depart,
    arrive: f.arrive,
    duration: '未抓取',
    economy: null,
    premium: null, // 超经，纯文本较难拆分，标 null
    business: null,
  };
}

/**
 * 对外主函数：抓一条航线的完整比价（两遍舱位）。
 * @param {object} q { origin, destination, date, returnDate, roundtrip }
 */
export async function scrapeCtripFlights(q) {
  const originCode = toCityCode(q.origin);
  const destCode = toCityCode(q.destination);
  const isRound = !!q.returnDate;
  const waitMs = isRound ? 75000 : 30000;

  const params = { originCode, destCode, date: q.date, returnDate: q.returnDate || null };

  const session = await CdpSession.attach({ reuseTab: false });
  try {
    // 第一遍：经济 + 超经
    const passYs = await scrapeOnce(session, params, 'y_s', waitMs);
    // 第二遍：公务 + 头等
    const passCf = await scrapeOnce(session, params, 'c_f', waitMs);

    const merged = mergeTwoPasses(passYs.flights, passCf.flights);

    // 升舱差价计算（往返商务 − 往返经济）
    for (const r of merged) {
      if (r.economy != null && r.business != null) {
        r.upgrade_diff = r.business - r.economy;
      } else {
        r.upgrade_diff = null;
      }
    }

    return {
      query: { origin: q.origin, destination: q.destination, date: q.date, returnDate: q.returnDate, roundtrip: isRound },
      snapshots: { economy: passYs.snapshot, business: passCf.snapshot },
      count: merged.length,
      flights: merged,
      note: '价格为携程页面抓取的观测值，带时间戳；解析不到的字段标"未抓取"，未做臆造。',
      raw_sample: {
        y_s_len: passYs.rawText?.length || 0,
        c_f_len: passCf.rawText?.length || 0,
      },
    };
  } finally {
    await session.close();
  }
}
