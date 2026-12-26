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
// 여자아이 둘: 첫째 yuha, 둘째 girl2(보라 원피스)
f = await family([{ name: '큰딸', gender: 'girl' }, { name: '작은딸', gender: 'girl' }], 'c@t');
assert.ok(f.imgs.includes('/assets/chars/yuha.webp') && f.imgs.includes('/assets/chars/girl2.webp'), f.imgs.join(','));
for (const u of ['/assets/walk/girl2.webp', '/assets/chars/face-girl2.webp', '/assets/chars/girl2.webp']) assert.equal((await fetch(f.base + u)).status, 200, u);
console.log('✓ 여자아이 둘: 첫째 yuha · 둘째 girl2');
await f.app.close();
// 남자 + 여자: 예전 그대로(yuel, yuha)
f = await family([{ name: '아들', gender: 'boy' }, { name: '딸', gender: 'girl' }], 'b@t');
assert.ok(f.imgs.includes('/assets/chars/yuel.webp') && f.imgs.includes('/assets/chars/yuha.webp') && !f.imgs.some((s) => /boy2|girl2/.test(s)), f.imgs.join(','));
console.log('✓ 남자+여자: 예전 그대로');
// 설정에서 직접 고르기: 아이 수정 창의 [캐릭터]에서 파란 후드 아이를 고르면 집 안 캐릭터가 바뀌고, 자동으로 되돌릴 수 있다
await f.pg.goto(`${f.base}/#/family`); await f.pg.waitForSelector('details[data-fold="members"] > summary'); await f.pg.click('details[data-fold="members"] > summary');
await f.pg.waitForSelector('[data-edit]');
const editBtn = f.pg.locator('li:has(b:text-is("아들")) [data-edit]'); await editBtn.click();
await f.pg.waitForSelector('.art-pick');
assert.equal(await f.pg.$$eval('.art-opt', (e) => e.length), 5, '자동 + 캐릭터 4개');
await f.pg.click('.art-opt:has(img[alt^="남자 ②"])'); await f.pg.click('form button[type=submit]'); await f.pg.waitForSelector('.sheet-wrap', { state: 'detached' });
await f.pg.goto(`${f.base}/#/`); await f.pg.waitForSelector('.kid-card'); await f.pg.waitForTimeout(800);
const after = await f.pg.$$eval('.wk-img', (e) => e.map((x) => x.getAttribute('src')));
assert.ok(after.includes('/assets/chars/boy2.webp'), after.join(','));
console.log('✓ 설정에서 캐릭터 직접 고르기');
// 캐릭터 크기: 딸을 70으로 → 집 안에서 70% 크기, 아들은 그대로(100)
await f.pg.goto(`${f.base}/#/family`); await f.pg.waitForSelector('details[data-fold="members"] > summary');
if (!(await f.pg.$eval('details[data-fold="members"]', (d) => d.open))) await f.pg.click('details[data-fold="members"] > summary');
await f.pg.locator('li:has(b:text-is("딸")) [data-edit]').click(); await f.pg.waitForSelector('.size-pick input');
await f.pg.$eval('.size-pick input', (e) => { e.value = '70'; e.dispatchEvent(new Event('input', { bubbles: true })); });
assert.equal(await f.pg.$eval('.size-pick output', (e) => e.value), '70', '슬라이더 옆 숫자가 바로 바뀐다');
await f.pg.click('form button[type=submit]'); await f.pg.waitForSelector('.sheet-wrap', { state: 'detached' });
await f.pg.goto(`${f.base}/#/`); await f.pg.waitForSelector('.kid-card'); await f.pg.waitForTimeout(800);
const scales = await f.pg.$$eval('.walker.sz-kid', (e) => e.map((w) => ({ id: w.dataset.walker, ks: w.style.getPropertyValue('--ks'), h: w.querySelector('.wk-img').getBoundingClientRect().height })));
const small = scales.find((s) => s.ks === '0.7'); const big = scales.find((s) => !s.ks);
assert.ok(small && big, JSON.stringify(scales));
assert.ok(small.h < big.h * 0.8, `70%는 작아야 한다: ${small.h} vs ${big.h}`);
console.log('✓ 캐릭터 크기 조절');
await f.app.close();
await browser.close();
assert.deepEqual(errors, [], errors.join(' | '));
console.log('UI E2E 15 통과');
