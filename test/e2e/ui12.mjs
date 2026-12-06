// 브라우저 E2E 12: 급식 탭 — 식단표 붙여넣기, 날짜 넘기기, 아이 폰은 보기만, 어른 아침 알림 설정
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createApp } from '../../server/app.js';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const shots = '/tmp/lf-shots'; fs.mkdirSync(shots, { recursive: true });
// 실제 식단표(11/2 시작)를 '이번 주 월요일'부터로 옮겨서 쓴다: 언제 돌려도 오늘 근처에 식단이 있다
const RAW = fs.readFileSync(new URL('../meals-sample.txt', import.meta.url), 'utf8').replace(/^\uFEFF/, '');
const kst = new Date(Date.now() + 9 * 3600e3); const dayMs = 864e5;
const mon0 = Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate()) - ((kst.getUTCDay() + 6) % 7) * dayMs; // 이번 주 월요일
const DOWK = ['일', '월', '화', '수', '목', '금', '토'];
const at = (n) => new Date(mon0 + n * dayMs); // 샘플의 n번째 날(월요일부터 센 날수)
const md = (d) => `${d.getUTCMonth() + 1}/${d.getUTCDate()}`;
const SAMPLE = RAW.split(/\r?\n/).filter(Boolean).map((l) => { const m = /^(\d+)\/(\d+)\(.\) \/ (.*)$/.exec(l); const off = Math.round((Date.UTC(2026, Number(m[1]) - 1, Number(m[2])) - Date.UTC(2026, 10, 2)) / dayMs); const d = at(off); return `${md(d)}(${DOWK[d.getUTCDay()]}) / ${m[3]}`; }).join('\n');
const app = createApp({ dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'lf-ui12-')) });
const port = await app.listen(0, '127.0.0.1');
const base = `http://127.0.0.1:${port}`;
const mk = () => ({ cookie: '', async call(m, u, b) { const r = await fetch(base + u, { method: m, headers: { 'X-Requested-With': 'lovefamily', 'Content-Type': 'application/json', cookie: this.cookie }, body: b && JSON.stringify(b) }); const sc = r.headers.get('set-cookie'); if (sc) this.cookie = sc.split(';')[0]; return { status: r.status, body: await r.json().catch(() => ({})) }; } });
const mom = mk(); await mom.call('POST', '/api/auth/register', { loginId: 'mom@t', password: 'secret1', role: 'mom' });
const me = (await mom.call('GET', '/api/me')).body; const [yuel, yuha] = me.kids.map((k) => k.id);
const { code } = (await mom.call('POST', `/api/kids/${yuel}/pair-code`)).body;

const browser = await chromium.launch({ args: ['--disable-dev-shm-usage', '--disable-gpu'] });
const errors = [];
const watch = (pg) => { pg.on('pageerror', (e) => errors.push(e.message)); return pg; };
const mp = watch(await (await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2 })).newPage());
await mp.goto(base + '/#/login'); await mp.fill('input[name=loginId]', 'mom@t'); await mp.fill('input[name=password]', 'secret1'); await mp.click('button[type=submit]'); await mp.waitForSelector('.kid-card');

// 1) 엄마 폰: 유엘 허브 → 급식 → 식단표 붙여넣기
await mp.goto(`${base}/#/kid/${yuel}`); await mp.click('a:has-text("급식")'); await mp.waitForSelector('.meal-card');
assert.ok((await mp.textContent('.meal-card')).includes('식단이 없어요'));
await mp.click('#paste'); await mp.fill('textarea[name=text]', SAMPLE); await mp.click('form button[type=submit]');
await mp.waitForSelector('.meal-list li'); await mp.waitForTimeout(400);
const first = await mp.$$eval('.meal-list li', (l) => l.map((x) => x.textContent));
assert.equal(first[0], '현미찹쌀밥', '붙여넣은 첫 날(11/2) 첫 메뉴');
console.log('✓ 식단표 붙여넣기 21일');
// 2) 날짜 넘기기(주말은 건너뜀) + 주간 목록 선택
await mp.click('#next'); await mp.waitForTimeout(200);
assert.ok((await mp.textContent('.day-nav h2')).includes(`${at(1).getUTCMonth() + 1}월 ${at(1).getUTCDate()}일`));
await mp.click(`.meal-day:has-text("${md(at(4))}")`); assert.ok((await mp.textContent('.meal-card')).includes('청국장찌개'));
await mp.click('#next'); assert.ok((await mp.textContent('.day-nav h2')).includes(`${at(7).getUTCMonth() + 1}월 ${at(7).getUTCDate()}일`), '금요일 다음은 월요일');
console.log('✓ 날짜 넘기기');
// 3) 하루 고치기
await mp.click('#edit'); await mp.fill('textarea[name=text]', '백미밥\n된장국\n돈가스'); await mp.click('form button[type=submit]');
await mp.waitForFunction(() => document.querySelector('.meal-list li')?.textContent === '백미밥');
console.log('✓ 하루 고치기');
// 4) 아침 알림 설정(엄마)
await mp.waitForSelector('#malert'); assert.equal(await mp.inputValue('#mtime'), '08:00'); assert.ok(await mp.isChecked('#malert'));
await mp.fill('#mtime', '07:40'); await mp.dispatchEvent('#mtime', 'change'); await mp.waitForTimeout(400);
assert.equal((await mom.call('GET', '/api/meals/alert')).body.time, '07:40');
await mp.click('#malert'); await mp.waitForTimeout(300); assert.equal((await mom.call('GET', '/api/meals/alert')).body.enabled, false);
await mp.screenshot({ path: path.join(shots, '90-meals-phone.png') });
console.log('✓ 아침 알림 설정');
// 5) 유엘 폰: 보기만(추가·고치기 버튼 없음, 알림 설정 없음), 유하 식단은 따로
const kp = watch(await (await browser.newContext({ ...devices['Galaxy S9+'] })).newPage());
await kp.goto(base + '/#/pair'); await kp.fill('input', code); await kp.click('button[type=submit]'); await kp.waitForSelector('.tab');
await kp.goto(`${base}/#/kid/${yuel}/meals`); await kp.waitForSelector('.meal-card');
assert.equal((await kp.$$('#paste, #edit, #malert')).length, 0, '아이 폰은 보기만');
await mp.goto(`${base}/#/kid/${yuha}/meals`); await mp.waitForSelector('.meal-card');
assert.ok((await mp.textContent('.meal-card')).includes('식단이 없어요'), '유하는 학교가 달라 따로');
await kp.screenshot({ path: path.join(shots, '91-meals-kid.png') });
console.log('✓ 아이 폰은 보기만 · 아이별로 따로');

// 6) 설정의 [새로고침]: 어른·아이 모두. 눌러도 로그인은 유지되고 화면이 다시 불러와진다
await kp.goto(`${base}/#/me`); await kp.waitForSelector('#refresh');
await kp.evaluate(() => { window.__marker = 1; });
await Promise.all([kp.waitForNavigation({ waitUntil: 'load' }), kp.click('#refresh')]);
await kp.waitForSelector('#refresh'); assert.equal(await kp.evaluate(() => window.__marker), undefined, '아이 폰: 페이지가 다시 불러와짐');
await mp.goto(`${base}/#/family`); await mp.waitForSelector('#refresh'); await mp.evaluate(() => { window.__marker = 1; });
await Promise.all([mp.waitForNavigation({ waitUntil: 'load' }), mp.click('#refresh')]);
await mp.waitForSelector('.tab'); assert.equal(await mp.evaluate(() => window.__marker), undefined, '어른 폰: 페이지가 다시 불러와짐');
assert.ok((await mom.call('GET', '/api/me')).status === 200, '로그인 유지');
// 7) 바탕화면 설치 버튼: 이미 설치돼 있지 않으면 안내(아이폰은 공유→홈 화면에 추가)가 뜬다
await mp.goto(`${base}/#/family`); await mp.waitForSelector('#install'); await mp.click('#install');
await mp.waitForSelector('.sheet'); assert.ok((await mp.textContent('.sheet')).includes('홈 화면에 추가'), '아이폰 안내');
await mp.click('.sheet [data-close]');
await kp.goto(`${base}/#/me`); await kp.waitForSelector('#install'); await kp.click('#install');
await kp.waitForSelector('.sheet'); assert.ok((await kp.textContent('.sheet')).includes('앱 설치'), '안드로이드 안내');
console.log('✓ 바탕화면 설치 버튼');
// 8) 급식 알림 점검 버튼
await mp.goto(`${base}/#/kid/${yuel}/meals`); await mp.waitForSelector('#mtest'); await mp.click('#mtest'); await mp.waitForSelector('.toast');
console.log('✓ 급식 알림 점검 버튼');
console.log('✓ 설정 새로고침(어른·아이)');
// 9) 어른 폰 하단 탭: 우리집·급식·시간표·통장·설정 — 급식·시간표는 위쪽 이름표로 아이를 고른다
await mp.goto(`${base}/#/`); await mp.waitForSelector('.tabs .tab');
assert.deepEqual(await mp.$$eval('.tabs .tab span:last-child', (e) => e.map((x) => x.textContent.trim())), ['우리집', '급식', '시간표', '통장', '설정']);
await mp.click('.tab[data-tab=meals]'); await mp.waitForSelector('.kid-tabs .kid-tab');
assert.equal(await mp.$$eval('.kid-tab', (e) => e.length), 2);
await mp.click(`.kid-tab[data-kid="${yuha}"]`); await mp.waitForTimeout(400); assert.ok((await mp.textContent('.meal-card')).includes('식단이 없어요'), '유하 탭: 식단 없음');
await mp.click(`.kid-tab[data-kid="${yuel}"]`); await mp.waitForTimeout(400); assert.ok((await mp.$$('.meal-list li')).length > 0, '유엘 탭: 식단 있음');
await mp.click('.tab[data-tab=timetable]'); await mp.waitForSelector('.tt-seg'); assert.ok((await mp.$('#add')) !== null, '시간표 + 수업 추가'); assert.equal(await mp.$$eval('.kid-tab', (e) => e.length), 2);
await mp.screenshot({ path: path.join(shots, '92-tabs-timetable.png') });
console.log('✓ 하단 탭 급식·시간표(아이 고르기)');
// 10) 서버가 느려도(3초) 한 번 본 급식·시간표는 바로 보인다(불러오는 중 없이)
await mp.route('**/api/kids/*/meals*', async (r) => { await new Promise((x) => setTimeout(x, 3000)); r.continue(); });
await mp.route('**/api/kids/*/timetable', async (r) => { await new Promise((x) => setTimeout(x, 3000)); r.continue(); });
await mp.click('.tab[data-tab=meals]'); await mp.waitForSelector('.meal-card', { timeout: 1000 });
assert.equal(await mp.$('.loading'), null, '급식: 불러오는 중 없이 바로');
await mp.click('.tab[data-tab=timetable]'); await mp.waitForSelector('.tt-seg', { timeout: 1000 });
assert.equal(await mp.$('.loading'), null, '시간표: 불러오는 중 없이 바로');
await mp.unroute('**/api/kids/*/meals*'); await mp.unroute('**/api/kids/*/timetable');
console.log('✓ 느린 서버에서도 급식·시간표 바로 보임');

await browser.close(); await app.close();
assert.deepEqual(errors, [], '브라우저 오류: ' + errors.join(' | '));
console.log('UI E2E 12 통과 · 스크린샷:', shots);
