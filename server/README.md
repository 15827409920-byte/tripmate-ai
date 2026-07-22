# TripMate 机票抓取后端

通过 CDP 接管本机真实 Chrome 抓携程航班（不逆向接口、不用无头浏览器）。
实现思路完全遵循「真实浏览器 + 携程」方案：驱动真实登录态的 Chrome 自己渲染页面，我们只读结果。

## 前置

- 本机安装了 Google Chrome
- Node ≥ 18

## 启动（3 步）

```bash
cd server
npm install

# 1) 启动一个带调试端口的真实 Chrome（独立 profile，不影响你日常 Chrome）
npm run chrome
#    首次请在弹出的 Chrome 里登录一次携程账号（保持登录态，反爬最稳）

# 2) 启动抓取服务
npm start
#    默认 http://127.0.0.1:8787
```

## 接口

### 健康检查
```
GET /api/health
→ { ok: true, chrome: "Chrome/xxx" }
```

### 机票抓取
```
GET /api/flights?origin=北京&destination=上海&date=2026-08-10
GET /api/flights?origin=上海&destination=法兰克福&date=2026-08-24&returnDate=2026-08-31   （往返）

→ {
  query, snapshots,
  count,
  flights: [
    { type, airline, flight_no, aircraft, depart, arrive, duration,
      economy, premium, business, upgrade_diff }   // upgrade_diff = 商务 − 经济（自费升舱差价）
  ]
}
```

- 单程约 30–60s，往返约 60–90s（两遍舱位查询：y_s 经济/超经 + c_f 公务/头等）
- 同一查询 1 小时内返回缓存
- 抓不到的字段标 `null`（对应"未抓取"，绝不臆造）

## 前端接入

在网站右上角 ⚙︎ 设置里，把「机票抓取后端地址」填成 `http://127.0.0.1:8787`。
之后机票比价页会：**优先真实抓取 → 失败回退 AI 估算**。

## 方案要点（已内置实现）

- ✅ URL 格式：`oneway-<出发码>-<到达码>?depdate=...&cabin=...`
- ✅ 舱位两遍查询（`y_s` + `c_f`）后按航班号合并
- ✅ 加载后直接读 `document.body.innerText`（不信计数器）
- ✅ 流式加载 + 滚动触发虚拟加载
- ✅ 换 URL 前先 about:blank 强制整页重载
- ✅ 自费升舱差价 = 往返商务 − 往返经济
- ✅ 绝不臆造，读不到标"未抓取"

## 注意

- 价格是带时间戳的观测值，波动大；仅供参考，实际以携程为准。
- 遇到验证码/登录，请在那个 Chrome 窗口里人工过闸。
- 真限流时退避冷却几分钟，别硬刷。
- 国际航线务必按往返算（单程商务是惩罚性定价）。
