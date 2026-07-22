# TripMate · AI 旅行助手（纯前端、可直接部署）

> 基于真实种草内容的 AI 旅行决策助手。**零后端 · 纯静态 · 一个 Key 直连 AI**。

## ✨ 已实现功能

- **📋 笔记导入生成行程**：粘贴多篇小红书笔记 → AI 抽取景点/餐厅/住宿/贴士 → 用户勾选+补充需求 → 生成结构化行程
- **💬 AI 对话助手**：Memory 驱动的对话式旅行规划，含首次偏好收集（5 个问题）、快捷入口、越用越懂你
- **🗺 行程详情**：文档模式（按天时间线，含来源标注、待办、预算面板）+ 地图模式（SVG 示意点位）
- **✏️ AI 修改行程**：一句话自然语言指令让 AI 改动行程（"Day2 改成博物馆"）
- **📤 导出 & 分享**：一键导出 Markdown；AI 生成小红书笔记草稿（标题+正文+标签）
- **✈️🏨 多平台比价**：机票 / 酒店 · 携程·飞猪·去哪儿/美团三平台价对比 + AI 建议
- **💵 算账**：多人 AA / 仅付款人 · 智能结算（最少转账笔数）
- **🎯 我的偏好**：基础偏好 + AI 学到的（自动从对话推断）+ 旅行历史 + 数据导入导出
- **🧭 发现页**：种草卡片，一键复用为自己的行程起点

## 🚀 直接部署（选一个即可）

### 方式 1 · 本地/静态托管
所有文件都是纯静态资源，直接放到任何静态托管即可：

- **本地预览**：`cd 项目目录 && python3 -m http.server 8765`，访问 http://127.0.0.1:8765
- **Vercel**：项目根目录 `vercel --prod`
- **Netlify**：拖拽整个文件夹到 [Netlify Drop](https://app.netlify.com/drop)
- **Tencent EdgeOne Pages**：`edgeone pages init && edgeone pages deploy`
- **GitHub Pages**：push 到仓库，Settings → Pages → 部署 root

### 方式 2 · 一键部署到 Cloudflare Pages
新建项目，Build command 留空，Publish directory 填 `.`（根目录），保存部署。

## 🔑 配置 AI（点右上角 ⚙︎ 设置）

**推荐 OpenRouter**（一个 Key 兼容 Claude / GPT / Gemini / Llama 等几十个模型）：

1. 打开 https://openrouter.ai/keys 生成 API Key
2. 点网站右上角 ⚙︎ 设置 → 粘贴 Key → 选择模型（默认 `anthropic/claude-3.5-sonnet`）
3. 保存即可，Key 只存在你的浏览器 LocalStorage

也支持：
- **OpenAI 官方**：Base `https://api.openai.com/v1`，模型 `gpt-4o` / `gpt-4o-mini`
- **任何 OpenAI 兼容接口**（DeepSeek / 智谱 / Kimi / 自建代理）

### 免费玩法
- OpenRouter 里搜 `:free` 后缀模型（如 `google/gemini-2.0-flash-exp:free`）零成本
- 不填 Key 也能用 — 全站进入**离线演示模式**，返回内置示例数据

## 🧩 项目结构

```
├── index.html            # 应用外壳（Tailwind CDN + 全局 UI）
├── styles.css            # 自定义样式（bubble/timeline/mini-map 等）
└── js/
    ├── main.js           # 入口 · 路由注册 · 设置弹窗
    ├── router.js         # 极简 hash 路由（带 :params 与 query）
    ├── store.js          # LocalStorage · Config/Memory/Trips/Convs
    ├── ai.js             # AI 服务层（OpenAI 兼容 · JSON 结构化输出）
    ├── demo.js           # 离线示例数据（无 Key 时使用）
    ├── ui.js             # UI 工具（md 渲染 · toast · 格式化）
    └── pages/
        ├── home.js       # / 首页 hero + 快捷入口
        ├── discover.js   # /discover 发现流
        ├── assistant.js  # /assistant AI 对话 + 偏好 onboarding
        ├── import.js     # /import 笔记导入 → 行程生成
        ├── trips.js      # /trips 列表 · /trips/:id 详情
        ├── compare.js    # /compare 机酒比价
        ├── profile.js    # /profile 偏好档案
        └── expenses.js   # /expenses 算账 & 结算
```

## 📌 关于爬虫与真实价格

浏览器端受 CORS/反爬限制**不能直接爬携程等 OTA**（PRD 也提到了 MVP 降级方案）：

- 笔记导入采用**用户手动粘贴正文**的降级方案（安全、稳定、任何人可用）
- 比价页目前用 AI 生成"合理估算"的示例（携程/飞猪/去哪儿三平台对比 UI + AI 建议）
- 若需要真实价格：接一个自己的爬虫后端（PRD 里 Playwright 那套），或对接第三方 OTA API，把 `js/ai.js` 里 `searchFlights` / `searchHotels` 换成你的接口即可 — UI 完全复用

## 🔒 隐私

- 所有数据（行程、偏好、对话历史、API Key）都保存在**你自己的浏览器 LocalStorage**
- 我们不搭任何后端，你的数据不经过任何第三方服务
- 唯一的外部请求：你自己配置的 AI 服务（如 OpenRouter）
- 支持一键导出/导入/清空所有数据（`我的` 页面底部）

## 🛠 开发

想要修改？

- 首页文案 → `js/pages/home.js`
- AI system prompt → `js/ai.js` 里的 `buildSystemPrompt`
- 主题色 → `index.html` 顶部 tailwind.config 的 `colors.brand`
- 加新页面 → 在 `js/pages/` 新建文件 → 在 `js/main.js` 用 `registerRoute` 注册

Enjoy your trip. ✈️
