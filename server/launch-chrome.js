// ========== 启动一个带调试端口的真实 Chrome ==========
// 用独立 profile，避免打断你日常的 Chrome。
// 首次启动后，请在这个 Chrome 里手动登录一次携程账号（保持登录态，反爬最稳）。

import { spawn } from 'child_process';
import os from 'os';
import path from 'path';
import fs from 'fs';

const PORT = process.env.CDP_PORT || 9222;
const profileDir = path.join(os.homedir(), 'tripmate-chrome-profile');
if (!fs.existsSync(profileDir)) fs.mkdirSync(profileDir, { recursive: true });

function findChrome() {
  const platform = os.platform();
  const candidates = platform === 'darwin'
    ? [
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        '/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary',
        '/Applications/Chromium.app/Contents/MacOS/Chromium',
      ]
    : platform === 'win32'
    ? [
        'C:/Program Files/Google/Chrome/Application/chrome.exe',
        'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
      ]
    : [
        '/usr/bin/google-chrome',
        '/usr/bin/chromium-browser',
        '/usr/bin/chromium',
      ];
  return candidates.find(p => fs.existsSync(p));
}

const chromePath = findChrome();
if (!chromePath) {
  console.error('❌ 未找到 Chrome，请先安装 Google Chrome：https://www.google.com/chrome/');
  process.exit(1);
}

const args = [
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profileDir}`,
  '--window-size=1440,900',
  '--no-first-run',
  '--no-default-browser-check',
  'https://flights.ctrip.com',
];

console.log(`🚀 启动 Chrome（调试端口 ${PORT}）...`);
console.log(`   Profile: ${profileDir}`);
console.log(`   探活: curl http://127.0.0.1:${PORT}/json/version`);
console.log(`\n👉 首次使用请在打开的 Chrome 里登录一次携程账号（保持登录态最稳）。\n`);

const child = spawn(chromePath, args, { detached: true, stdio: 'ignore' });
child.unref();
console.log('✅ Chrome 已在后台启动。现在可以运行: node index.js');
