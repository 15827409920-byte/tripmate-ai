// ========== CDP (Chrome DevTools Protocol) 客户端 ==========
// 通过 WebSocket 接管一个已开 --remote-debugging-port 的真实 Chrome。
// 核心理念（来自用户方案）：不逆向接口、不用无头浏览器，
// 而是驱动真实登录态的 Chrome 自己渲染页面，我们只读结果。

import WebSocket from 'ws';

const CDP_HOST = process.env.CDP_HOST || '127.0.0.1';
const CDP_PORT = process.env.CDP_PORT || 9222;

/** 探活：返回 Chrome 版本信息，失败抛错 */
export async function probe() {
  const res = await fetch(`http://${CDP_HOST}:${CDP_PORT}/json/version`);
  if (!res.ok) throw new Error(`CDP 探活失败: ${res.status}`);
  return res.json();
}

/** 列出所有标签页 target */
async function listTargets() {
  const res = await fetch(`http://${CDP_HOST}:${CDP_PORT}/json/list`);
  return res.json();
}

/** 新建一个标签页，返回其 target 信息 */
async function newTab(url = 'about:blank') {
  const res = await fetch(`http://${CDP_HOST}:${CDP_PORT}/json/new?${encodeURIComponent(url)}`, {
    method: 'PUT',
  }).catch(() => fetch(`http://${CDP_HOST}:${CDP_PORT}/json/new?${encodeURIComponent(url)}`));
  return res.json();
}

/** 关闭标签页 */
async function closeTab(id) {
  try { await fetch(`http://${CDP_HOST}:${CDP_PORT}/json/close/${id}`); } catch (e) {}
}

/**
 * 一个到单个标签页的 CDP 会话，封装 send/eval/navigate。
 */
export class CdpSession {
  constructor(wsUrl, targetId) {
    this.wsUrl = wsUrl;
    this.targetId = targetId;
    this.ws = null;
    this.msgId = 0;
    this.pending = new Map();
  }

  static async attach({ reuseTab = false } = {}) {
    let target;
    if (reuseTab) {
      const targets = await listTargets();
      target = targets.find(t => t.type === 'page');
    }
    if (!target) target = await newTab('about:blank');
    const session = new CdpSession(target.webSocketDebuggerUrl, target.id);
    await session.connect();
    return session;
  }

  connect() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.wsUrl, { perMessageDeflate: false, maxPayload: 200 * 1024 * 1024 });
      this.ws.on('open', () => resolve());
      this.ws.on('error', reject);
      this.ws.on('message', raw => {
        let msg;
        try { msg = JSON.parse(raw.toString()); } catch (e) { return; }
        if (msg.id && this.pending.has(msg.id)) {
          const { resolve, reject } = this.pending.get(msg.id);
          this.pending.delete(msg.id);
          if (msg.error) reject(new Error(msg.error.message));
          else resolve(msg.result);
        }
      });
    });
  }

  send(method, params = {}) {
    const id = ++this.msgId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`CDP 调用超时: ${method}`));
        }
      }, 30000);
    });
  }

  /** 导航到 URL；先 about:blank 强制整页重载（方案里的踩坑对策） */
  async navigate(url, { blankFirst = true } = {}) {
    await this.send('Page.enable');
    if (blankFirst) {
      await this.send('Page.navigate', { url: 'about:blank' });
      await sleep(400);
    }
    await this.send('Page.navigate', { url });
  }

  /** 在页面执行 JS，返回结果值 */
  async eval(expression) {
    const r = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (r.exceptionDetails) {
      throw new Error('页面 JS 异常: ' + (r.exceptionDetails.text || 'unknown'));
    }
    return r.result?.value;
  }

  /** 直接读全文 innerText（方案里的血泪要点：别信计数器） */
  async innerText() {
    return this.eval('document.body ? document.body.innerText : ""');
  }

  async close() {
    try { this.ws?.close(); } catch (e) {}
    await closeTab(this.targetId);
  }
}

export function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
