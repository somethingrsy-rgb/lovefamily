// 브라우저 E2E 16: 낙서 안내(코치마크) — 처음 한 번 자동, 건너뛰기, 다시 보기, 바탕화면 설치 강조
import { createRequire } from 'node:module';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import assert from 'node:assert/strict';
import { createApp } from '../../server/app.js';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const app = createApp({ dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'lf-ui16-')) });
const port = await app.listen(0, '127.0.0.1'); const base = `http://127.0.0.1:${port}`;
await fetch(base + '/api/auth/register', { method: 'POST', headers: { 'X-Requested-With': 'lovefamily', 'Content-Type': 'application/json' }, body: JSON.stringify({ loginId: 'm@t', password: 'secret1', role: 'mom' }) });
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const ctx = await browser.newContext({ ...devices['iPhone 13'] });
await ctx.addInitScript(() => localStorage.setItem('coach-e2e', '1'));
const pg = await ctx.newPage(); const errors = []; pg.on('pageerror', (e) => errors.push(e.message));
await pg.goto(base + '/#/login'); await pg.waitForSelector('#coach'); assert.ok((await pg.textContent('.coach-text')).includes('한글'), '로그인 안내: 한글 아이디 OK');
assert.equal(await pg.$eval('#coachagain.bounce', (e) => getComputedStyle(e).animationName), 'lf-bounce', '새 가족 만들기 통통 튐');
await pg.click('.coach-skip'); await pg.click('#coachagain'); await pg.waitForSelector('#coach'); assert.ok((await pg.textContent('.coach-text')).includes('한글'), '로그인 화면에서 다시 보기'); await pg.click('.coach-skip'); await pg.fill('input[name=loginId]', 'm@t'); await pg.fill('input[name=password]', 'secret1'); await pg.click('button[type=submit]');
// 1) 우리집: 처음엔 자동으로 나오고, 누를 때마다 다음 컷
console.log('login done'); await pg.waitForSelector('#coach', { timeout: 5000 }); console.log('coach up');
assert.ok((await pg.textContent('.coach-text')).includes('알림장'), '첫 컷은 거실(알림장)');
await pg.click('#coach'); assert.ok((await pg.textContent('.coach-text')).includes('아이'), '두 번째 컷은 아이 누르기');
await pg.click('.coach-skip'); assert.ok(!(await pg.$('#coach')), '건너뛰기로 닫힘');
// 2) 다시 들어와도 안 나옴
await pg.goto(base + '/#/meals'); await pg.waitForSelector('#coach'); await pg.click('.coach-skip'); await pg.goto(base + '/#/'); await pg.waitForTimeout(1500);
assert.ok(!(await pg.$('#coach')), '본 안내는 다시 안 나옴');
// 3) 설정: 바탕화면 설치 빨간 테두리 + 첫 컷이 설치 안내, 끝까지 넘기면 닫힘
await pg.goto(base + '/#/family'); await pg.waitForSelector('#coach');
const t = await pg.textContent('.coach-text'); assert.ok(t.includes('바탕화면 설치') && t.includes('앱처럼'), '설치가 꼭 필요하다고 설명');
assert.equal(await pg.$eval('#install', (e) => getComputedStyle(e).borderTopColor), 'rgb(255, 59, 48)', '설치 버튼 빨간 테두리');
assert.ok((await pg.textContent('#install')).includes('바탕화면 설치'));
let n = 0; while (await pg.$('#coach') && n++ < 30) await pg.click('#coach');
assert.ok(n > 8, '설정은 모든 칸을 설명: ' + n);
// 4) 다시 보기
await pg.click('#coachagain'); await pg.waitForSelector('#coach'); await pg.click('.coach-skip');
assert.deepEqual(errors, []);
console.log('UI E2E 16 통과'); await browser.close(); process.exit(0);
