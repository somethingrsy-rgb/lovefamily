import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setup } from './helpers.js';

const MIN = 60000;
test('거실 기기 어른 확인: 쓰는 동안 이어지고, 조회만으로는 늘지 않으며, 3시간이 지나면 다시 확인', async () => {
  const f = await setup({ withRoutines: false });
  try {
    const tok = await f.elevate('mom', f.pw.mom); const H = { 'X-Elevation': tok };
    const exp = () => f.core.get('SELECT expires_at FROM elevations').expires_at;
    const t0 = f.clock.t; assert.equal(exp(), t0 + 30 * MIN, '처음 30분');
    // 20분 뒤: 단순 조회(/api/me)는 시간을 늘리지 않는다
    f.clock.t = t0 + 20 * MIN;
    assert.ok((await f.device.ok('GET', '/api/me', undefined, H)).elevated);
    assert.equal(exp(), t0 + 30 * MIN);
    // 어른 권한이 필요한 요청(keepalive)은 늘린다: 지금부터 30분
    assert.equal((await f.device.ok('POST', '/api/auth/keepalive', {}, H)).leftMs, 30 * MIN);
    assert.equal(exp(), t0 + 50 * MIN);
    // 계속 쓰면 이어진다(25분 간격으로 6번 = 2시간 30분 뒤에도 유효)
    for (let i = 1; i <= 6; i++) { f.clock.t = t0 + 20 * MIN + i * 25 * MIN; assert.equal((await f.device.call('POST', '/api/auth/keepalive', {}, H)).status, 200, `${i}번째`); }
    // 3시간이 넘으면 더는 늘지 않아서, 마지막 연장 뒤 30분이 지나면 풀린다
    f.clock.t = t0 + 3 * 60 * MIN + 5 * MIN; await f.device.call('POST', '/api/auth/keepalive', {}, H); // 한계 안에서 한 번 더(마지막)
    f.clock.t = t0 + 4 * 60 * MIN; assert.equal((await f.device.call('POST', '/api/auth/keepalive', {}, H)).status, 401, '3시간 넘게 쓰고 한참 뒤에는 다시 확인');
    // 어른 확인이 없는 기기·아이 폰은 keepalive 불가
    assert.equal((await f.device.call('POST', '/api/auth/keepalive', {})).status, 401);
  } finally { await f.close(); }
});
