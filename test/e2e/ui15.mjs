// 브라우저 E2E 15: 남자아이가 둘이면 둘째 남자아이는 boy2 캐릭터(첫째는 yuel), 남자·여자 형제는 예전 그대로
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createApp } from '../../server/app.js';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const browser = await chromium.launch({ args: ['--disable-dev-shm-usage', '--disable-gpu'] });
const errors = [];

async function family(kids, login) {
  const app = createApp({ dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'lf-ui15-')) });
  const port = await app.listen(0, '127.0.0.1'); const base = `http://127.0.0.1:${port}`;
  const r = await fetch(base + '/api/auth/register', { method: 'POST', headers: { 'X-Requested-With': 'lovefamily', 'Content-Type': 'application/json' }, body: JSON.stringify({ loginId: login, password: 'secret1', role: 'mom', kids }) });
  assert.equal(r.status, 201);
  const pg = await (await browser.newContext({ ...devices['iPhone 13'] })).newPage(); pg.on('pageerror', (e) => errors.push(e.message));
  await pg.goto(base + '/#/login'); await pg.fill('input[name=loginId]', login); await pg.fill('input[name=password]', 'secret1'); await pg.click('button[type=submit]'); await pg.waitForSelector('.kid-card'); await pg.waitForTimeout(1000);
  const imgs = await pg.$$eval('.wk-img', (e) => e.map((x) => x.getAttribute('src')));
  return { app, pg, base, imgs };
}

// 남자아이 둘: 첫째 yuel, 둘째 boy2
let f = await family([{ name: '큰아들', gender: 'boy' }, { name: '작은아들', gender: 'boy' }], 'a@t');
assert.ok(f.imgs.includes('/assets/chars/yuel.webp') && f.imgs.includes('/assets/chars/boy2.webp'), f.imgs.join(','));
// 둘째 남자아이의 걷기 그림·프로필 얼굴이 실제로 있다
for (const u of ['/assets/walk/boy2.webp', '/assets/chars/face-boy2.webp', '/assets/chars/boy2.webp']) assert.equal((await fetch(f.base + u)).status, 200, u);
console.log('✓ 남자아이 둘: 첫째 yuel · 둘째 boy2');
await f.app.close();
// 남자 + 여자: 예전 그대로(yuel, yuha)
f = await family([{ name: '아들', gender: 'boy' }, { name: '딸', gender: 'girl' }], 'b@t');
assert.ok(f.imgs.includes('/assets/chars/yuel.webp') && f.imgs.includes('/assets/chars/yuha.webp') && !f.imgs.some((s) => s.includes('boy2')), f.imgs.join(','));
console.log('✓ 남자+여자: 예전 그대로');
await f.app.close();
await browser.close();
assert.deepEqual(errors, [], errors.join(' | '));
console.log('UI E2E 15 통과');
