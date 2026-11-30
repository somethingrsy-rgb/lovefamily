// 브라우저 E2E 13: 아이 폰마다 자기 활동 알림만 — 유하의 활동이 끝나도 유엘 폰에는 소리·팝업이 없다
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createApp } from '../../server/app.js';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
let skew = 0; const MIN = 60000;
const app = createApp({ dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'lf-ui13-')), now: () => Date.now() + skew });
const port = await app.listen(0, '127.0.0.1');
const base = `http://127.0.0.1:${port}`;
const mk = () => ({ cookie: '', async call(m, u, b) { const r = await fetch(base + u, { method: m, headers: { 'X-Requested-With': 'lovefamily', 'Content-Type': 'application/json', cookie: this.cookie }, body: b && JSON.stringify(b) }); const sc = r.headers.get('set-cookie'); if (sc) this.cookie = sc.split(';')[0]; return { status: r.status, body: await r.json().catch(() => ({})) }; } });
const mom = mk(); await mom.call('POST', '/api/auth/register', { loginId: 'mom@t', password: 'secret1', role: 'mom' });
const me = (await mom.call('GET', '/api/me')).body; const [yuel, yuha] = me.kids.map((k) => k.id);
const acts = (await mom.call('GET', '/api/activities')).body; const brush = acts.find((a) => a.kind === 'brush');
const pair = async (kid) => (await mom.call('POST', `/api/kids/${kid}/pair-code`)).body.code;

const browser = await chromium.launch({ args: ['--disable-dev-shm-usage', '--disable-gpu'] });
const errors = [];
const phone = async (kid) => {
  const pg = await (await browser.newContext({ ...devices['Galaxy S9+'] })).newPage(); pg.on('pageerror', (e) => errors.push(e.message));
  await pg.goto(base + '/#/pair'); await pg.fill('input', await pair(kid)); await pg.click('button[type=submit]'); await pg.waitForSelector('.tab'); await pg.waitForTimeout(800);
  return pg;
};
const A = await phone(yuel); const B = await phone(yuha);
// 유하만 양치 활동을 시작하고 끝나게 한다
await mom.call('POST', `/api/kids/${yuha}/timers`, { activityId: brush.id });
skew += 12 * MIN; app.settle();
await B.waitForSelector('.tp-card.end', { timeout: 8000 });
console.log('✓ 유하 폰: 유하의 활동 종료 알림이 뜬다');
// 유엘 폰: 앱을 다시 열고(조회) 한동안 기다려도 유하 활동의 알림·전체 화면이 없다
await A.reload(); await A.waitForSelector('.tab'); await A.waitForTimeout(2500);
await A.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
await A.waitForTimeout(1500);
assert.equal((await A.$$('.tp-card, .tp-wrap')).length, 0, '유엘 폰에 유하의 알림이 뜨면 안 된다');
console.log('✓ 유엘 폰: 유하의 알림은 뜨지 않는다');
await browser.close(); await app.close();
assert.deepEqual(errors, [], errors.join(' | '));
console.log('UI E2E 13 통과');
