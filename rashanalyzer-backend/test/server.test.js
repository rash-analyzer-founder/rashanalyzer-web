const assert = require('node:assert/strict');
const { test } = require('node:test');
const { openDatabase } = require('../src/database');
const { createServer } = require('../src/server');

async function withServer(run) {
  const db = openDatabase(':memory:');
  const instance = createServer({ db });
  await new Promise((resolve) => instance.server.listen(0, '127.0.0.1', resolve));
  const address = instance.server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    await run(baseUrl);
  } finally {
    await new Promise((resolve) => instance.io.close(resolve));
    db.close();
  }
}

async function postJson(url, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  return fetch(url, { method: 'POST', headers, body: JSON.stringify(body) });
}

test('accounts persist and authenticate, and current league is server-backed', async () => {
  await withServer(async (baseUrl) => {
    const registration = await postJson(`${baseUrl}/api/auth/register`, {
      username: 'learner01',
      displayName: 'Learner One',
      password: 'a-strong-password',
    });
    assert.equal(registration.status, 201);
    const account = await registration.json();
    assert.equal(account.user.username, 'learner01');

    const currentResponse = await fetch(`${baseUrl}/api/league/current`, {
      headers: { Authorization: `Bearer ${account.token}` },
    });
    assert.equal(currentResponse.status, 200);
    const current = await currentResponse.json();
    assert.equal(current.tier, 'Bronze');
    assert.equal(current.divisionSize, 1);
    assert.equal(current.standings[0].displayName, 'Learner One');

    const login = await postJson(`${baseUrl}/api/auth/login`, {
      username: 'LEARNER01',
      password: 'a-strong-password',
    });
    assert.equal(login.status, 200);
    assert.equal((await login.json()).user.id, account.user.id);
  });
});

test('lesson sync is authenticated, idempotent, and updates the live division score', async () => {
  await withServer(async (baseUrl) => {
    const registration = await postJson(`${baseUrl}/api/auth/register`, {
      username: 'learner02',
      displayName: 'Learner Two',
      password: 'another-strong-password',
    });
    const account = await registration.json();
    const event = {
      event_id: 'event-0001',
      event_type: 'LESSON_COMPLETED',
      payload_json: JSON.stringify({
        lessonId: 'math-basics',
        courseId: 'hyper_math',
        baseXp: 20,
        accuracy: 1,
      }),
    };

    const unauthorized = await postJson(`${baseUrl}/api/learn/sync/push`, { events: [event] });
    assert.equal(unauthorized.status, 401);

    const sync = () =>
      postJson(`${baseUrl}/api/learn/sync/push`, { events: [event] }, account.token);
    const first = await (await sync()).json();
    const duplicate = await (await sync()).json();
    assert.deepEqual(first.ackedIds, ['event-0001']);
    assert.deepEqual(duplicate.xpAwards, [{ eventId: 'event-0001', xpAwarded: 20 }]);

    const leagueResponse = await fetch(`${baseUrl}/api/league/current`, {
      headers: { Authorization: `Bearer ${account.token}` },
    });
    const league = await leagueResponse.json();
    assert.equal(league.weeklyXp, 20);
    assert.equal(league.standings[0].weeklyXp, 20);
  });
});

test('sync rejects non-object payloads and event IDs owned by another account', async () => {
  await withServer(async (baseUrl) => {
    const createAccount = (username) =>
      postJson(`${baseUrl}/api/auth/register`, {
        username,
        displayName: username,
        password: 'a-strong-password',
      });
    const first = await (await createAccount('learner03')).json();
    const second = await (await createAccount('learner04')).json();
    const event = {
      event_id: 'event-cross-account',
      event_type: 'LESSON_COMPLETED',
      payload_json: JSON.stringify({ lessonId: 'math-basics', baseXp: 10, accuracy: 1 }),
    };

    const firstSync = await postJson(
      `${baseUrl}/api/learn/sync/push`,
      { events: [event] },
      first.token
    );
    assert.equal(firstSync.status, 200);

    const crossAccountReplay = await postJson(
      `${baseUrl}/api/learn/sync/push`,
      { events: [event] },
      second.token
    );
    assert.equal(crossAccountReplay.status, 409);

    const invalidPayload = await postJson(
      `${baseUrl}/api/learn/sync/push`,
      { events: [{ ...event, event_id: 'event-invalid-payload', payload_json: 'null' }] },
      second.token
    );
    assert.equal(invalidPayload.status, 400);
  });
});
