import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';
import { FILES } from '../site.config.ts';
import { API_URL, findLatest, parseRelease, STORAGE_KEY } from '../src/lib/release.ts';

const answer = (version: string) => ({
  tag_name: version,
  published_at: '2027-01-02T03:04:05Z',
  body: '### Mới\n- Một thay đổi',
  assets: [
    { name: 'SHA256SUMS.txt', size: 200 },
    { name: FILES.android, size: 3_000_000 },
    { name: FILES.windows, size: 9_000_000 },
  ],
});

const store = new Map<string, string>();
const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
const reply = (status: number, body: unknown) => mock.method(globalThis, 'fetch', async () => Response.json(body, { status }));

beforeEach(() => {
  store.clear();
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true });
});
afterEach(() => mock.restoreAll());

test('reads version, date, sizes and notes', () => {
  assert.deepEqual(parseRelease(answer('v9.8.7')), {
    version: 'v9.8.7',
    publishedAt: '2027-01-02T03:04:05Z',
    sizes: { windows: 9_000_000, android: 3_000_000 },
    notes: '### Mới\n- Một thay đổi',
  });
});

test('refuses anything that is not a release', () => {
  for (const bad of [null, undefined, 'x', [], {}, { message: 'Not Found' }, { ...answer('v1'), tag_name: '' }, { ...answer('v1'), published_at: null }]) {
    assert.equal(parseRelease(bad), null);
  }
  assert.deepEqual(parseRelease({ ...answer('v1'), assets: undefined, body: null })?.sizes, { windows: null, android: null });
});

test('a newer release replaces the kept one', async () => {
  reply(200, answer('v1.0.0'));
  await findLatest();
  mock.restoreAll();
  const fetch = reply(200, answer('v1.0.1'));
  const state = await findLatest();
  assert.equal(fetch.mock.calls[0]!.arguments[0], API_URL);
  assert.equal(state.status === 'latest' && state.release.version, 'v1.0.1');
  assert.match(store.get(STORAGE_KEY)!, /v1\.0\.1/);
});

test('when GitHub fails, the kept release comes back marked as saved', async () => {
  reply(200, answer('v1.0.0'));
  const fresh = await findLatest();
  const failures = [
    () => reply(403, { message: 'API rate limit exceeded' }),
    () => reply(404, { message: 'Not Found' }),
    () => reply(200, { surprise: true }),
    () => mock.method(globalThis, 'fetch', async () => { throw new TypeError('offline'); }),
    () => mock.method(globalThis, 'fetch', async () => new Response('<html>')),
  ];
  for (const fail of failures) {
    mock.restoreAll();
    fail();
    const state = await findLatest();
    assert.equal(state.status, 'saved');
    assert.deepEqual(state.status === 'saved' && state.release, fresh.status === 'latest' && fresh.release);
  }
});

test('with nothing kept, or broken storage, a failure is simply unknown', async () => {
  reply(500, {});
  assert.deepEqual(await findLatest(), { status: 'unknown' });
  store.set(STORAGE_KEY, '{"checkedAt":"2027-01-01T00:00:00Z","answer":{"tag_name":5}}');
  assert.deepEqual(await findLatest(), { status: 'unknown' });
  store.set(STORAGE_KEY, 'not json');
  assert.deepEqual(await findLatest(), { status: 'unknown' });
  const blocked = () => { throw new Error('SecurityError'); };
  Object.defineProperty(globalThis, 'localStorage', { value: { getItem: blocked, setItem: blocked }, configurable: true });
  assert.deepEqual(await findLatest(), { status: 'unknown' });
  mock.restoreAll();
  reply(200, answer('v2.0.0'));
  assert.equal((await findLatest()).status, 'latest');
});
