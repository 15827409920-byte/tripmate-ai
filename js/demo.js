// ========== Offline demo fallbacks ==========
// When user hasn't configured API key, return believable sample data.

export function demoReply(userText, history = []) {
  const t = (userText || '').toLowerCase();
  const trimmed = (userText || '').trim();

  if (!trimmed) return '你好！我是 TripMate，可以帮你规划行程、比价、解析笔记。想去哪里？';

  // Onboarding intents
  if (/你好|hi|hello|hey/.test(t)) {
    return `你好呀！我是 **TripMate** 🧭\n\n可以帮你做这些事：\n- 📋 粘贴多篇小红书笔记 → 一键整合行程\n- ✈️ 机票 / 🏨 酒店 多平台比价\n- 🗺 对话式行程规划、地图排线、待办清单\n- 💾 记住你的偏好，越用越懂你\n\n先告诉我：你最近想去哪玩几天？`;
  }

  // Destination + days pattern
  const m = trimmed.match(/(去|想去|要去)?\s*([^\s，,]+?)\s*(玩|去|旅行|旅游)?\s*(\d+)\s*天/);
  if (m) {
    const dest = m[2], days = m[4];
    return `**${dest} ${days}天**，好路线！几个快速问题（一次回答即可）：\n\n1. 大概什么时间出发？\n2. 几个人？情侣 / 朋友 / 家庭 / 独自？\n3. 更想看自然风景 🏞、人文历史 🏛、美食 🍜 还是躺平放松 ☕？\n4. 预算大概多少？穷游 / 适中 / 品质优先？\n\n如果你收藏了笔记，也可以直接把内容贴给我，我按真实种草内容来排。`;
  }

  if (/机票|航班|飞机|fly|flight/.test(t)) {
    return '要不要点上方 **比价** 页直接搜？告诉我：出发城市、到达城市、日期，我给你拉多平台价格对比。';
  }
  if (/酒店|住宿|hotel/.test(t)) {
    return '好的！告诉我：目的地、入住日期、退房日期、预算。我给你按性价比排序对比多个平台。';
  }
  if (/笔记|种草|小红书/.test(t)) {
    return '把笔记正文（或链接分享文本）粘贴到 **笔记导入** 页，我会抽取里面的景点、餐厅、住宿、避坑贴士，然后合成一份行程给你。';
  }

  return `收到 —— "${trimmed.slice(0, 40)}${trimmed.length > 40 ? '…' : ''}"。\n\n目前处于**离线演示模式**（未配置 API Key），仅能返回示例回复。\n\n👉 点右上角 **⚙︎ 设置** 填入 OpenRouter Key 即可获得真实 AI 能力，然后我就能：\n- 精准解析你贴的笔记\n- 生成结构化行程 JSON\n- 结合你的历史偏好个性化推荐\n\n（OpenRouter 支持 Claude/GPT/Gemini 等几十个模型，一个 Key 全搞定）`;
}

export function demoParseNotes(text) {
  // basic guess destination
  const destMatch = (text || '').match(/(北京|上海|杭州|成都|重庆|西安|大理|丽江|三亚|厦门|青岛|长沙|苏州|南京|广州|深圳|香港|东京|京都|大阪|首尔|清迈|曼谷|巴厘岛)/);
  const dest = destMatch ? destMatch[1] : '目的地';
  return {
    destination: dest,
    spots: [
      { name: `${dest}·核心地标`, reason: '多篇笔记高频推荐', tips: '早上人少，光线好', source: '笔记1,笔记3' },
      { name: `${dest}·文艺街区`, reason: '出片圣地', tips: '下午 3-5 点最佳', source: '笔记2' },
      { name: `${dest}·夜景观景台`, reason: '夜晚必去', tips: '带外套，风大', source: '笔记1' },
    ],
    restaurants: [
      { name: '本地老字号 A', dish: '招牌菜/特色小吃', avg_price: '¥80/人', source: '笔记2,笔记4' },
      { name: '网红咖啡馆 B', dish: '手冲/甜品', avg_price: '¥60/人', source: '笔记3' },
    ],
    hotels: [
      { name: '市中心精品酒店 C', price_range: '¥450-600/晚', rating: '4.7', source: '笔记1' },
      { name: '文艺民宿 D', price_range: '¥280-380/晚', rating: '4.6', source: '笔记4' },
    ],
    transport: [
      { info: '机场到市区打车约 40 分钟 ¥80', source: '笔记1' },
    ],
    tips: [
      { content: '周末人多，建议工作日出行', source: '笔记2' },
      { content: '雨季 6-7 月，注意带伞', source: '笔记3' },
    ],
  };
}

export function demoItinerary({ destination, days, dates, companions, budget, pace, sourceItems }) {
  const d = destination || '目的地';
  const daysN = Number(days) || 3;
  const paceMap = { '紧凑': 6, '正常': 4, '休闲': 2 };
  const perDay = paceMap[pace] || 4;

  const src = sourceItems || {};
  const spots = (src.spots || []).slice();
  const restaurants = (src.restaurants || []).slice();
  const hotels = (src.hotels || []).slice();

  // Fill defaults if empty
  if (spots.length === 0) {
    spots.push(
      { name: `${d}·核心地标`, source: '示例' },
      { name: `${d}·老城区`, source: '示例' },
      { name: `${d}·观景台`, source: '示例' },
      { name: `${d}·艺术区`, source: '示例' },
    );
  }
  if (restaurants.length === 0) {
    restaurants.push(
      { name: '本地老字号', dish: '特色菜', avg_price: '¥80/人', source: '示例' },
      { name: '文艺咖啡馆', dish: '手冲', avg_price: '¥60/人', source: '示例' },
    );
  }
  if (hotels.length === 0) {
    hotels.push({ name: '市中心精品酒店', price_range: '¥450/晚', source: '示例' });
  }

  const startDate = dates ? new Date(dates.split('~')[0] || dates.split('至')[0] || Date.now()) : new Date();
  const days_plan = [];
  let spotIdx = 0, restIdx = 0;
  for (let i = 0; i < daysN; i++) {
    const date = new Date(startDate);
    date.setDate(date.getDate() + i);
    const items = [];
    if (i === 0) {
      items.push({ time: '10:00', type: 'transport', title: `抵达${d}`, desc: '打车到酒店约 40min', location: '机场→市区', duration: '40min', cost: '¥80', source: '', tips: '' });
      items.push({ time: '11:30', type: 'hotel', title: `入住 ${hotels[0].name}`, desc: hotels[0].price_range || '', location: '', duration: '', cost: hotels[0].price_range || '', source: hotels[0].source || '', tips: '' });
    }
    const morningSpot = spots[spotIdx % spots.length]; spotIdx++;
    items.push({ time: i === 0 ? '13:30' : '09:00', type: 'meal', title: `午餐 ${restaurants[restIdx % restaurants.length].name}`, desc: restaurants[restIdx % restaurants.length].dish || '', location: '', duration: '1h', cost: restaurants[restIdx % restaurants.length].avg_price || '¥80/人', source: restaurants[restIdx % restaurants.length].source || '', tips: '' });
    restIdx++;
    items.push({ time: i === 0 ? '15:00' : '10:30', type: 'spot', title: morningSpot.name, desc: morningSpot.reason || '', location: '', duration: '2h', cost: '免费', source: morningSpot.source || '', tips: morningSpot.tips || '' });
    if (perDay >= 4) {
      const afternoonSpot = spots[spotIdx % spots.length]; spotIdx++;
      items.push({ time: '15:30', type: 'spot', title: afternoonSpot.name, desc: afternoonSpot.reason || '', location: '', duration: '2h', cost: '¥60', source: afternoonSpot.source || '', tips: afternoonSpot.tips || '' });
    }
    items.push({ time: '18:30', type: 'meal', title: `晚餐 ${restaurants[restIdx % restaurants.length].name}`, desc: restaurants[restIdx % restaurants.length].dish || '', location: '', duration: '1.5h', cost: restaurants[restIdx % restaurants.length].avg_price || '¥100/人', source: '', tips: '' });
    restIdx++;
    if (perDay >= 6) {
      items.push({ time: '20:30', type: 'activity', title: '夜游/散步', desc: '沿主街闲逛', location: '', duration: '1h', cost: '免费', source: '', tips: '带外套' });
    }
    days_plan.push({
      day: i + 1,
      date: date.toISOString().slice(0, 10),
      theme: i === 0 ? '抵达 & 城市初印象' : i === daysN - 1 ? '轻松收尾' : `深度探索 Day ${i + 1}`,
      items,
    });
  }

  const budgetPerPerson = { '穷游': 1200, '适中': 2500, '品质优先': 5000 }[budget] || 2500;

  return {
    title: `${d} ${daysN}天${daysN - 1}夜行程`,
    destination: d,
    days: daysN,
    dates: dates || '',
    companions: companions || 2,
    budget_per_person: budgetPerPerson,
    summary: `一份${pace || '正常'}节奏的${d}行程，融合${spots.length}个景点与${restaurants.length}家餐厅推荐。`,
    todo_list: [
      { content: '订机票', done: false },
      { content: `订 ${hotels[0].name}`, done: false },
      { content: '下载离线地图', done: false },
      { content: '查询目的地天气', done: false },
    ],
    budget_breakdown: {
      transport: Math.round(budgetPerPerson * 0.35),
      accommodation: Math.round(budgetPerPerson * 0.3),
      food: Math.round(budgetPerPerson * 0.2),
      tickets: Math.round(budgetPerPerson * 0.1),
      other: Math.round(budgetPerPerson * 0.05),
    },
    days_plan,
  };
}

export function demoFlights({ origin, destination, date }) {
  const airlines = [
    { code: 'CA', name: '国航', aircraft: 'A320' },
    { code: 'MU', name: '东航', aircraft: 'B737' },
    { code: 'CZ', name: '南航', aircraft: 'A321' },
    { code: 'HU', name: '海航', aircraft: 'B738' },
    { code: 'MF', name: '厦航', aircraft: 'B737' },
    { code: '3U', name: '川航', aircraft: 'A320' },
  ];
  const times = [
    ['06:20', '08:40'],
    ['08:00', '10:30'],
    ['10:15', '12:45'],
    ['12:30', '15:00'],
    ['15:45', '18:20'],
    ['19:00', '21:35'],
    ['21:30', '23:55'],
  ];
  const flights = [];
  const N = 7;
  for (let i = 0; i < N; i++) {
    const a = airlines[i % airlines.length];
    const t = times[i];
    const base = 480 + Math.floor(Math.random() * 380);
    flights.push({
      flight_no: `${a.code}${1000 + Math.floor(Math.random() * 8000)}`,
      airline: a.name,
      aircraft: a.aircraft,
      depart: t[0],
      arrive: t[1],
      duration: '2h' + (10 + Math.floor(Math.random() * 40)) + 'm',
      stops: '直飞',
      prices: {
        ctrip: base,
        fliggy: base + (Math.floor(Math.random() * 30) - 15),
        qunar: base - Math.floor(Math.random() * 20),
      },
      min_price: base - 15,
    });
  }
  flights.sort((a, b) => a.min_price - b.min_price);
  return {
    query: { origin, destination, date },
    flights,
    suggestion: `${destination} 方向直飞航班充足；早班 8:00 起飞普遍便宜 10-15%，如果时间灵活可考虑周三/周四出发，价格通常低于周末。`,
  };
}

export function demoHotels({ destination, checkin, checkout }) {
  const base = [
    { name: `${destination}·湖畔精品酒店`, stars: 5, area: '市中心', score: 4.8, features: ['近地铁', '含早', '湖景'] },
    { name: `${destination}·文艺民宿`, stars: 4, area: '老城区', score: 4.7, features: ['独立小院', '设计感'] },
    { name: `${destination}·艺术连锁酒店`, stars: 4, area: '商圈', score: 4.6, features: ['24小时前台', '含早'] },
    { name: `${destination}·度假会所`, stars: 5, area: '景区', score: 4.9, features: ['泳池', 'SPA'] },
    { name: `${destination}·经济快捷`, stars: 3, area: '交通枢纽', score: 4.4, features: ['近地铁'] },
    { name: `${destination}·青年旅舍`, stars: 2, area: '古城', score: 4.5, features: ['社交氛围'] },
  ];
  const hotels = base.map(h => {
    const p = 200 + Math.floor(Math.random() * 800);
    return {
      ...h,
      prices: {
        ctrip: p,
        fliggy: p - 20 + Math.floor(Math.random() * 20),
        meituan: p + Math.floor(Math.random() * 40),
      },
      min_price: p - 20,
    };
  });
  hotels.sort((a, b) => a.min_price - b.min_price);
  return { query: { destination, checkin, checkout }, hotels };
}
