import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setup } from './helpers.js';

test('아이 캐릭터 직접 고르기: 어른이 바꾸고, 잘못된 값은 거절, 비우면 자동으로 돌아가며, 아이 폰은 못 바꾼다', async () => {
  const f = await setup({ withRoutines: false });
  try {
    const { yuel, yuha } = f.ids;
    const art = async (id) => (await f.mom.ok('GET', '/api/me')).kids.find((k) => k.id === id).art;
    assert.equal(await art(yuel), null, '처음에는 자동');
    assert.equal((await f.mom.ok('PATCH', `/api/members/${yuel}`, { art: 'boy2' })).art, 'boy2');
    assert.equal(await art(yuel), 'boy2'); assert.equal(await art(yuha), null);
    assert.equal((await f.mom.call('PATCH', `/api/members/${yuel}`, { art: 'robot' })).status, 400, '그림이 없는 값');
    assert.equal(await art(yuel), 'boy2', '실패하면 그대로');
    assert.equal((await f.mom.ok('PATCH', `/api/members/${yuel}`, { art: '' })).art, null, '비우면 자동');
    // 다른 값(이름)만 바꿔도 캐릭터 선택은 유지된다
    await f.mom.ok('PATCH', `/api/members/${yuha}`, { art: 'yuel' }); await f.mom.ok('PATCH', `/api/members/${yuha}`, { name: '유하2' });
    assert.equal(await art(yuha), 'yuel');
    // 아이(거실 기기, 어른 확인 없음)는 바꿀 수 없다
    assert.equal((await f.device.call('PATCH', `/api/members/${yuha}`, { art: 'yuha' })).status, 401);
  } finally { await f.close(); }
});
