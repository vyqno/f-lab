const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../server');

async function withServer(run) {
  const server = createApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    await run(baseUrl);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

function jsonOptions(body) {
  return {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body)
  };
}

test('GET /tasks starts with an empty task list', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/tasks`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), []);
  });
});

test('POST /tasks creates tasks with unique IDs', async () => {
  await withServer(async (baseUrl) => {
    const first = await fetch(`${baseUrl}/tasks`, jsonOptions({ title: 'Buy milk' }));
    const second = await fetch(`${baseUrl}/tasks`, jsonOptions({ title: 'Walk dog' }));

    assert.equal(first.status, 201);
    assert.equal(second.status, 201);
    const firstTask = await first.json();
    const secondTask = await second.json();
    assert.equal(firstTask.title, 'Buy milk');
    assert.equal(secondTask.title, 'Walk dog');
    assert.notEqual(firstTask.id, secondTask.id);
  });
});

test('POST /tasks rejects blank and non-string titles', async () => {
  await withServer(async (baseUrl) => {
    const blank = await fetch(`${baseUrl}/tasks`, jsonOptions({ title: '   ' }));
    const wrongType = await fetch(`${baseUrl}/tasks`, jsonOptions({ title: 123 }));

    assert.equal(blank.status, 400);
    assert.equal(wrongType.status, 400);
  });
});

test('DELETE /tasks/:id removes a task and it is absent afterwards', async () => {
  await withServer(async (baseUrl) => {
    const created = await fetch(`${baseUrl}/tasks`, jsonOptions({ title: 'Delete me' }));
    const task = await created.json();
    const deleted = await fetch(`${baseUrl}/tasks/${task.id}`, { method: 'DELETE' });

    assert.equal(deleted.status, 204);
    assert.equal(await deleted.text(), '');

    const list = await fetch(`${baseUrl}/tasks`);
    assert.deepEqual(await list.json(), []);
  });
});

test('DELETE /tasks/:id distinguishes invalid and missing IDs', async () => {
  await withServer(async (baseUrl) => {
    const invalid = await fetch(`${baseUrl}/tasks/nope`, { method: 'DELETE' });
    const zero = await fetch(`${baseUrl}/tasks/0`, { method: 'DELETE' });
    const missing = await fetch(`${baseUrl}/tasks/999`, { method: 'DELETE' });

    assert.equal(invalid.status, 400);
    assert.equal(zero.status, 400);
    assert.equal(missing.status, 404);
  });
});

test('malformed JSON returns 400 and unknown routes return 404', async () => {
  await withServer(async (baseUrl) => {
    const malformed = await fetch(`${baseUrl}/tasks`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{"title":'
    });
    const unknown = await fetch(`${baseUrl}/missing`);

    assert.equal(malformed.status, 400);
    assert.equal(unknown.status, 404);
  });
});

test('each createApp call has separate in-memory state', async () => {
  const first = createApp();
  const second = createApp();
  const firstServer = first.listen(0);
  const secondServer = second.listen(0);
  await Promise.all([
    new Promise((resolve) => firstServer.once('listening', resolve)),
    new Promise((resolve) => secondServer.once('listening', resolve))
  ]);

  try {
    const firstUrl = `http://127.0.0.1:${firstServer.address().port}`;
    const secondUrl = `http://127.0.0.1:${secondServer.address().port}`;
    await fetch(`${firstUrl}/tasks`, jsonOptions({ title: 'Only first app' }));

    const secondList = await fetch(`${secondUrl}/tasks`);
    assert.deepEqual(await secondList.json(), []);
  } finally {
    await Promise.all([
      new Promise((resolve, reject) => firstServer.close((error) => (error ? reject(error) : resolve()))),
      new Promise((resolve, reject) => secondServer.close((error) => (error ? reject(error) : resolve())))
    ]);
  }
});
