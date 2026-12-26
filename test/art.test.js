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

test('아이 캐릭터 크기: 40~150(%)로 정하고, 100이면 기본으로 돌아가며, 범위를 벗어나면 거절한다', async () => {
  const f = await setup({ withRoutines: false });
  try {
    const { yuel } = f.ids;
    const size = async () => (await f.mom.ok('GET', '/api/me')).kids.find((k) => k.id === yuel).size;
    assert.equal(await size(), 100, '처음에는 100');
    assert.equal((await f.mom.ok('PATCH', `/api/members/${yuel}`, { size: 70 })).size, 70);
    assert.equal(await size(), 70);
    for (const bad of [39, 151, 'abc', 70.5, null]) assert.equal((await f.mom.call('PATCH', `/api/members/${yuel}`, { size: bad })).status, 400, String(bad));
    assert.equal(await size(), 70, '실패하면 그대로');
    await f.mom.ok('PATCH', `/api/members/${yuel}`, { name: '유엘2' }); assert.equal(await size(), 70, '다른 값만 바꿔도 유지');
    assert.equal((await f.mom.ok('PATCH', `/api/members/${yuel}`, { size: 100 })).size, 100, '100 = 기본');
    // 어른에게는 크기가 없다
    assert.equal((await f.mom.ok('GET', '/api/me')).adults.every((a) => a.size === undefined), true);
  } finally { await f.close(); }
});

test('가입할 때·아이 추가할 때도 캐릭터를 고를 수 있다(안 고르면 자동, 이상한 값은 거절)', async () => {
  const f = await setup({ withRoutines: false });
  try {
    // 아이 추가
    const k = await f.mom.ok('POST', '/api/kids', { name: '셋째', gender: 'girl', art: 'girl2' });
    assert.equal(k.art, 'girl2');
    const k2 = await f.mom.ok('POST', '/api/kids', { name: '넷째', gender: 'boy' });
    assert.equal(k2.art, null);
    assert.equal((await f.mom.call('POST', '/api/kids', { name: '다섯째', gender: 'boy', art: 'robot' })).status, 400);
    // 가입(새 가족)
    const { Client } = await import('./helpers.js');
    const c = new Client(f.base, 'x');
    const r = await c.call('POST', '/api/auth/register', { loginId: 'art@test', password: 'secret1', role: 'mom', kids: [{ name: '가', gender: 'boy', art: 'boy2' }, { name: '나', gender: 'girl', art: '' }] });
    assert.equal(r.status, 201);
    const me = await c.ok('GET', '/api/me');
    assert.deepEqual(me.kids.map((x) => x.art), ['boy2', null]);
    assert.equal((await new Client(f.base, 'y').call('POST', '/api/auth/register', { loginId: 'art2@test', password: 'secret1', role: 'mom', kids: [{ name: '가', gender: 'boy', art: 'robot' }] })).status, 400);
  } finally { await f.close(); }
});
