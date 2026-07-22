// ========== 真实丰富的内置数据 ==========
// 基于真实地点/餐厅/酒店知识整理，用于发现页、种草页、首页展示。
// 价格为大致区间，实际以平台为准。

// ---------- 发现·行程（他人验证过的完整行程）----------
export const CURATED_TRIPS = [
  {
    id: 'ct_hz3',
    title: '杭州3天2夜｜西湖+灵隐+龙井茶山',
    dest: '杭州', days: 3, budget: 2200, companions: '情侣',
    author: '小杭本地喵', verified: true, likes: 3821, collects: 1560,
    cover: '#0ea5a6',
    tags: ['自然', '人文', '慢节奏'],
    highlights: ['断桥白堤日落', '灵隐飞来峰', '龙井村茶园', '外婆家/绿茶餐厅'],
    excerpt: '经典不踩雷的杭州三天：Day1西湖环线，Day2灵隐+法喜寺，Day3龙井茶山骑行。含真实餐厅与避坑。',
    days_plan: [
      { day: 1, theme: '西湖环线', items: [
        { time: '09:30', type: 'spot', title: '断桥→白堤→平湖秋月', desc: '沿北山街走，梧桐成荫', cost: '免费', tips: '早上人少光线好' },
        { time: '12:00', type: 'meal', title: '绿茶餐厅(西溪店)', desc: '面包诱惑、绿茶烤鸡', cost: '¥75/人', tips: '提前取号' },
        { time: '14:30', type: 'spot', title: '苏堤骑行', desc: '共享单车环湖', cost: '¥5', tips: '苏堤禁行需推行部分路段' },
        { time: '18:00', type: 'spot', title: '雷峰塔看日落', desc: '登塔俯瞰全湖', cost: '¥40' },
      ]},
      { day: 2, theme: '灵隐禅意', items: [
        { time: '08:30', type: 'spot', title: '灵隐寺+飞来峰', desc: '飞来峰石窟造像', cost: '¥75', tips: '需先买飞来峰门票再买灵隐香花券' },
        { time: '12:30', type: 'meal', title: '灵隐素斋(法喜寺旁)', desc: '18元素面性价比高', cost: '¥30/人' },
        { time: '14:30', type: 'spot', title: '法喜寺', desc: '许愿灵验、黄墙拍照', cost: '免费' },
        { time: '17:00', type: 'spot', title: '杨公堤/茅家埠', desc: '人少景美的西湖西线', cost: '免费' },
      ]},
      { day: 3, theme: '龙井茶山', items: [
        { time: '09:00', type: 'spot', title: '龙井村茶园', desc: '茶园徒步、采茶体验', cost: '免费' },
        { time: '11:30', type: 'meal', title: '龙井草堂/农家菜', desc: '龙井虾仁、笋干', cost: '¥90/人' },
        { time: '14:00', type: 'spot', title: '中国茶叶博物馆', desc: '免费、出片', cost: '免费' },
      ]},
    ],
  },
  {
    id: 'ct_cd4',
    title: '成都4天｜宽窄巷子+熊猫+都江堰',
    dest: '成都', days: 4, budget: 2600, companions: '朋友',
    author: '蓉城吃货团', verified: true, likes: 5612, collects: 2890,
    cover: '#ff8a08',
    tags: ['美食', '人文', '亲子'],
    highlights: ['大熊猫繁育基地', '宽窄巷子', '都江堰', '小龙翻大江火锅'],
    excerpt: '成都经典四天，熊猫基地一定要早去看抢C位的滚滚。含8家真实馆子清单。',
    days_plan: [
      { day: 1, theme: '市区漫游', items: [
        { time: '10:00', type: 'spot', title: '宽窄巷子', desc: '掏耳朵、盖碗茶', cost: '免费' },
        { time: '12:30', type: 'meal', title: '钢管厂五区小郡肝串串', desc: '牛肉串、脑花', cost: '¥70/人' },
        { time: '15:00', type: 'spot', title: '人民公园鹤鸣茶社', desc: '喝茶摆龙门阵', cost: '¥20起' },
        { time: '19:00', type: 'meal', title: '小龙翻大江火锅', desc: '牛油锅底、鲜毛肚', cost: '¥120/人' },
      ]},
      { day: 2, theme: '熊猫日', items: [
        { time: '07:30', type: 'spot', title: '大熊猫繁育研究基地', desc: '早去看幼崽最活跃', cost: '¥55', tips: '8点前入园、月亮产房必看' },
        { time: '13:00', type: 'meal', title: '马旺子川菜', desc: '青花椒鱼、粉蒸肉', cost: '¥90/人' },
        { time: '16:00', type: 'spot', title: '东郊记忆', desc: '工业风园区、拍照', cost: '免费' },
      ]},
      { day: 3, theme: '都江堰青城山', items: [
        { time: '08:30', type: 'transport', title: '动车去都江堰', desc: '成都→都江堰约30min', cost: '¥15' },
        { time: '09:30', type: 'spot', title: '都江堰水利工程', desc: '鱼嘴、飞沙堰', cost: '¥80' },
        { time: '14:00', type: 'spot', title: '青城山前山', desc: '道教名山、清幽', cost: '¥80' },
      ]},
      { day: 4, theme: '悠闲收尾', items: [
        { time: '10:00', type: 'spot', title: '锦里古街', desc: '三国文化、小吃', cost: '免费' },
        { time: '12:00', type: 'meal', title: '陈麻婆豆腐(总店)', desc: '正宗麻婆豆腐', cost: '¥60/人' },
      ]},
    ],
  },
  {
    id: 'ct_xa4',
    title: '西安4天｜兵马俑+城墙+回民街',
    dest: '西安', days: 4, budget: 2400, companions: '家庭',
    author: '长安十二时辰', verified: true, likes: 4230, collects: 2010,
    cover: '#bb4d05',
    tags: ['历史', '美食', '亲子'],
    highlights: ['秦始皇兵马俑', '大唐不夜城', '永兴坊摔碗酒', '城墙骑行'],
    excerpt: '来西安就是穿越回大唐。兵马俑请一定请讲解，不然就是看土坑。',
    days_plan: [
      { day: 1, theme: '古城初印象', items: [
        { time: '10:00', type: 'spot', title: '西安城墙骑行', desc: '环城一圈约100min', cost: '¥54+租车¥45' },
        { time: '13:00', type: 'meal', title: '老孙家泡馍', desc: '牛羊肉泡馍自己掰', cost: '¥45/人' },
        { time: '19:00', type: 'spot', title: '大唐不夜城+大雁塔', desc: '不倒翁小姐姐、灯光', cost: '免费' },
      ]},
      { day: 2, theme: '兵马俑', items: [
        { time: '08:30', type: 'spot', title: '秦始皇兵马俑', desc: '一二三号坑', cost: '¥120', tips: '务必请讲解或租语音' },
        { time: '14:00', type: 'spot', title: '华清宫', desc: '长恨歌背景地', cost: '¥120' },
      ]},
      { day: 3, theme: '回坊美食', items: [
        { time: '10:00', type: 'spot', title: '回民街+永兴坊', desc: '摔碗酒、biangbiang面', cost: '免费' },
        { time: '15:00', type: 'spot', title: '陕西历史博物馆', desc: '国宝级文物', cost: '免费', tips: '提前预约、抢票' },
      ]},
      { day: 4, theme: '收尾', items: [
        { time: '10:00', type: 'spot', title: '钟鼓楼', desc: '古城中心', cost: '¥50' },
      ]},
    ],
  },
  {
    id: 'ct_dl4',
    title: '大理4天｜洱海环线+双廊+苍山',
    dest: '大理', days: 4, budget: 2800, companions: '情侣',
    author: '风花雪月阿朵', verified: true, likes: 6890, collects: 3420,
    cover: '#088585',
    tags: ['自然', '骑行', '慢节奏'],
    highlights: ['洱海生态廊道骑行', '双廊古镇', '苍山感通索道', '喜洲古镇破酥粑粑'],
    excerpt: '环洱海骑行是大理的灵魂。避开旅游团，住海景民宿看日出。',
    days_plan: [
      { day: 1, theme: '古城漫步', items: [
        { time: '14:00', type: 'spot', title: '大理古城', desc: '洋人街、人民路', cost: '免费' },
        { time: '18:00', type: 'meal', title: '再回首梅子井酸辣鱼', desc: '本地人推荐', cost: '¥80/人' },
      ]},
      { day: 2, theme: '洱海西线', items: [
        { time: '09:00', type: 'spot', title: '洱海生态廊道骑行', desc: '才村→喜洲段最美', cost: '电瓶车¥50' },
        { time: '12:30', type: 'meal', title: '喜洲破酥粑粑', desc: '甜咸两种', cost: '¥10' },
        { time: '15:00', type: 'spot', title: '喜洲古镇稻田', desc: '海舌公园', cost: '免费' },
      ]},
      { day: 3, theme: '双廊日出', items: [
        { time: '06:30', type: 'spot', title: '双廊看日出', desc: '南诏风情岛方向', cost: '免费' },
        { time: '10:00', type: 'spot', title: '挖色镇小普陀', desc: '海景机位', cost: '免费' },
      ]},
      { day: 4, theme: '苍山', items: [
        { time: '09:00', type: 'spot', title: '感通索道上苍山', desc: '玉带云游路', cost: '¥120' },
      ]},
    ],
  },
];

// ---------- 发现·景点种草（小红书真人笔记风格）----------
// category: spot(景点) / food(餐厅) / hotel(酒店) / experience(体验)
export const NOTES = [
  { id: 'n1', category: 'spot', dest: '杭州', title: '西湖十景私藏机位｜避开人潮的日落', author: '爱拍照的鹿', likes: 2340, cover: '#0ea5a6',
    body: '杨公堤和茅家埠是西湖西线，游客团几乎不来。傍晚5-6点光线打在水面上超级出片，还能拍到断桥拍不到的空镜。', tags: ['西湖', '摄影', '小众'] },
  { id: 'n2', category: 'food', dest: '成都', title: '本地人从小吃到大的苍蝇馆子清单', author: '成都胃', likes: 5610, cover: '#ff8a08',
    body: '明婷饭店的姜汁热窝鸡、蒜泥白肉必点；牛王庙怪味面；建设路夜市的烤脑花。人均40就能吃到扶墙出。', tags: ['成都', '苍蝇馆子', '川菜'] },
  { id: 'n3', category: 'hotel', dest: '大理', title: '洱海边这家海景房性价比封神', author: '住遍洱海', likes: 1890, cover: '#088585',
    body: '双廊某无边泳池客栈，¥580/晚含早，房间正对洱海开窗即是海。早上在泳池边喝咖啡看日出，值回票价。缺点是离大理古城40min车程。', tags: ['大理', '海景房', '民宿'] },
  { id: 'n4', category: 'experience', dest: '西安', title: '永兴坊摔碗酒｜仪式感拉满', author: '大唐女子图鉴', likes: 3120, cover: '#bb4d05',
    body: '5元一碗米酒，喝完把碗摔碎图个岁岁(碎碎)平安。晚上人多氛围好，配上biangbiang面和肉夹馍，把陕西小吃一网打尽。', tags: ['西安', '体验', '网红'] },
  { id: 'n5', category: 'spot', dest: '重庆', title: '洪崖洞不用挤！对岸机位才是王道', author: '山城棒棒', likes: 4200, cover: '#79340d',
    body: '真正拍洪崖洞夜景的机位在千厮门大桥上和江北嘴。晚上7点亮灯，比在洪崖洞里面挤强100倍。李子坝轻轨穿楼也建议去对面居民楼拍。', tags: ['重庆', '夜景', '机位'] },
  { id: 'n6', category: 'food', dest: '杭州', title: '杭帮菜到底吃哪家？实测8家给结论', author: '杭州觅食记', likes: 2780, cover: '#0ea5a6',
    body: '游客首选绿茶/外婆家性价比高但偏甜；本地宴请金沙厅、玉玲珑；小馆子推荐方老大面馆的片儿川、知味观的小笼。西湖醋鱼慎点，多数店做得腥。', tags: ['杭州', '杭帮菜', '避坑'] },
  { id: 'n7', category: 'hotel', dest: '成都', title: '春熙路太古里步行可达的设计酒店', author: '差旅达人', likes: 1450, cover: '#ff8a08',
    body: '博舍(The Temple House)贵但值得体验，￥1500+；平价推荐亚朵/桔子水晶太古里店，￥400左右，出门就是IFS和太古里，逛吃逛吃巨方便。', tags: ['成都', '市中心', '设计酒店'] },
  { id: 'n8', category: 'experience', dest: '大理', title: '洱海骑行攻略｜租什么车走哪条线', author: '风花雪月阿朵', likes: 3890, cover: '#088585',
    body: '环洱海128km，全程骑太累。推荐才村→喜洲这段生态廊道，风景最好路最平。租电瓶车¥50-80/天比自行车省力。切记防晒，高原紫外线毒。', tags: ['大理', '骑行', '洱海'] },
  { id: 'n9', category: 'spot', dest: '西安', title: '陕历博免费但一票难求｜抢票攻略', author: '长安十二时辰', likes: 2010, cover: '#bb4d05',
    body: '陕西历史博物馆基本陈列免费，但每天限额、提前3天放票秒空。抢不到可以买￥30的何家村专题+基本陈列联票，反而好约。国宝馆值得单独看。', tags: ['西安', '博物馆', '抢票'] },
  { id: 'n10', category: 'food', dest: '重庆', title: '重庆火锅本地榜｜别再去网红店排队', author: '山城棒棒', likes: 6120, cover: '#79340d',
    body: '珮姐、周师兄是给游客的。本地人吃五斗米、佩姐老火锅(不是珮姐)、天宝食府。九宫格涮鸭肠毛肚，黄喉七上八下。牛油锅底香得很。', tags: ['重庆', '火锅', '本地'] },
  { id: 'n11', category: 'experience', dest: '杭州', title: '龙井村采茶+炒茶一日体验', author: '茶山小妹', likes: 980, cover: '#0ea5a6',
    body: '清明前后去龙井村，茶农家可以体验采茶+手工炒茶，￥120左右含一泡自己炒的茶带走。顺便在茶园拍照，绿油油超治愈。', tags: ['杭州', '采茶', '体验'] },
  { id: 'n12', category: 'hotel', dest: '西安', title: '住城墙里｜这家四合院酒店太有味道', author: '大唐女子图鉴', likes: 1230, cover: '#bb4d05',
    body: '书院门附近的四合院改造酒店，￥600左右，青砖灰瓦、天井院落，出门就是碑林和城墙。晚上安静，早上被鸟叫醒，比住高楼有味道多了。', tags: ['西安', '四合院', '古城'] },
];

export function notesByCategory(cat) {
  if (!cat || cat === 'all') return NOTES;
  return NOTES.filter(n => n.category === cat);
}
