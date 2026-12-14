// 브라우저 E2E 14: 어른끼리 메시지 — 엄마가 아빠에게 보내고, 아빠 폰에 알림·대화가 뜨고, 답장한다
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createApp } from '../../server/app.js';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const shots = '/tmp/lf-shots'; fs.mkdirSync(shots, { recursive: true });
const app = createApp({ dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'lf-ui14-')) });
const port = await app.listen(0, '127.0.0.1');
const base = `http://127.0.0.1:${port}`;
const mk = () => ({ cookie: '', async call(m, u, b) { const r = await fetch(base + u, { method: m, headers: { 'X-Requested-With': 'lovefamily', 'Content-Type': 'application/json', cookie: this.cookie }, body: b && JSON.stringify(b) }); const sc = r.headers.get('set-cookie'); if (sc) this.cookie = sc.split(';')[0]; return { status: r.status, body: await r.json().catch(() => ({})) }; } });
const mom = mk(); await mom.call('POST', '/api/auth/register', { loginId: 'mom@t', password: 'secret1', role: 'mom' });
const me = (await mom.call('GET', '/api/me')).body;
await mk().call('POST', '/api/auth/join', { code: me.family.code, loginId: 'dad@t', password: 'secret2', role: 'dad' });

const browser = await chromium.launch({ args: ['--disable-dev-shm-usage', '--disable-gpu'] });
const errors = [];
const phone = async (login, pw) => {
  const pg = await (await browser.newContext({ ...devices['iPhone 13'] })).newPage(); pg.on('pageerror', (e) => errors.push(e.message));
  await pg.goto(base + '/#/login'); await pg.fill('input[name=loginId]', login); await pg.fill('input[name=password]', pw); await pg.click('button[type=submit]'); await pg.waitForSelector('.kid-card'); await pg.waitForTimeout(500);
  return pg;
};
const m = await phone('mom@t', 'secret1'); const d = await phone('dad@t', 'secret2');

// 엄마: 받은 편지함 → 아빠에게 메시지
await m.goto(`${base}/#/inbox`); await m.waitForSelector('a:has-text("아빠에게")');
await m.click('a:has-text("아빠에게")'); await m.waitForSelector('.chat-form');
assert.match(m.url(), /#\/adult-chat\//);
await m.click('.phrases .chip:has-text("전화해 줘")'); await m.waitForSelector('.bubbles li.me');
await m.fill('.chat-form input', '오늘 저녁 뭐 먹을까요'); await m.press('.chat-form input', 'Enter');
await m.waitForFunction(() => document.querySelectorAll('.bubbles li.me').length === 2);
console.log('✓ 엄마가 아빠에게 메시지 2개');
await m.screenshot({ path: path.join(shots, '93-adult-chat.png') });

// 아빠: 받은 편지함에 엄마 대화(안 읽음), 열어서 답장
await d.goto(`${base}/#/inbox`); await d.waitForSelector('.threads a[href^="#/adult-chat/"]');
assert.ok((await d.textContent('.threads a[href^="#/adult-chat/"] .badge')).trim() === '2', '안 읽은 2건');
await d.click('.threads a[href^="#/adult-chat/"]'); await d.waitForSelector('.bubbles li.other');
assert.equal(await d.$$eval('.bubbles li.other', (e) => e.length), 2);
await d.fill('.chat-form input', '치킨 어때요'); await d.press('.chat-form input', 'Enter');
await d.waitForFunction(() => document.querySelectorAll('.bubbles li.me').length === 1);
console.log('✓ 아빠가 받고 답장');
// 엄마 폰에 답장이 실시간으로 도착(입력칸에 커서가 있으면 화면 갱신을 미루므로 커서를 뺀다)
await m.evaluate(() => document.activeElement?.blur());
await m.waitForFunction(() => document.querySelectorAll('.bubbles li.other').length === 1, null, { timeout: 8000 });
console.log('✓ 엄마 폰에 답장 도착');
await browser.close(); await app.close();
assert.deepEqual(errors, [], errors.join(' | '));
console.log('UI E2E 14 통과');
