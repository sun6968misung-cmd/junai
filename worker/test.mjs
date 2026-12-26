// 실행: node worker/test.mjs  (비밀번호 확인·충돌 처리·저장 번호, 자료실 올리기·목록·받기·지우기)
import assert from 'node:assert/strict';
import worker from './index.js';

// Node에는 Cloudflare 전용 timingSafeEqual이 없어서 같은 뜻으로 채움
crypto.subtle.timingSafeEqual ||= (a, b) => Buffer.from(a).equals(Buffer.from(b));

const store = new Map(), metas = new Map();
const env = { PASSWORD: 'pw', FILES_PASSWORD: 'fp', KV: {
  get: async k => store.get(k) ?? null,
  put: async (k, v, o) => { store.set(k, v); metas.set(k, o?.metadata); },
  delete: async k => { store.delete(k); metas.delete(k); },
  getWithMetadata: async k => ({ value: store.get(k) ?? null, metadata: metas.get(k) ?? null }),
  list: async ({ prefix }) => ({ list_complete: true,
    keys: [...store.keys()].filter(k => k.startsWith(prefix)).map(name => ({ name, metadata: metas.get(name) })) }),
} };
const call = (method, body, pw = 'pw', path = '/', extra = {}) => worker.fetch(new Request('https://x' + path, {
  method, body, headers: { Authorization: 'Bearer ' + pw, Origin: 'https://junai.kr', ...extra } }), env);

assert.equal((await call('GET', undefined, 'wrong')).status, 401);
assert.equal((await call('GET', undefined, '')).status, 401);
assert.equal((await call('GET')).status, 200);

let r = await call('PUT', JSON.stringify({ rev: 0, todos: [1] }));
assert.equal(r.status, 200);
assert.equal((await r.json()).rev, 1);

r = await call('PUT', JSON.stringify({ rev: 0, todos: [2] }));  // 다른 기기의 옛 번호
assert.equal(r.status, 409);
assert.deepEqual(await r.json(), { rev: 1, todos: [1] });

assert.equal((await call('PUT', '[1]')).status, 400);
assert.equal((await call('PUT', 'x'.repeat(1_000_001))).status, 413);

// 자료실: 비밀번호는 따로, 시작 페이지 비밀번호로는 못 엶
const up = (name, body = 'abc') => call('POST', body, 'fp', '/files', { 'X-Name': encodeURIComponent(name) });
assert.equal((await call('GET', undefined, 'pw', '/files')).status, 401);
assert.equal((await call('GET', undefined, 'fp', '/')).status, 401);
assert.equal((await up('a.html')).status, 415);
assert.equal((await up('a.svg')).status, 415);
assert.equal((await up('noext')).status, 415);
assert.equal((await up('빈.pdf', '')).status, 400);
assert.equal((await up('큰.pdf', new Uint8Array(20 * 1024 * 1024 + 1))).status, 413);
r = await up('매출표.XLSX', 'xlsx-bytes');
assert.equal(r.status, 200);
const f = await r.json();
assert.equal(f.type, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
assert.equal(f.size, 10);
r = await call('GET', undefined, 'fp', '/files');
assert.deepEqual((await r.json()).map(x => x.name), ['매출표.XLSX']);
r = await call('GET', undefined, 'fp', '/files/' + f.id);
assert.equal(r.headers.get('Content-Type'), f.type);
assert.equal(await r.text(), 'xlsx-bytes');
assert.equal((await call('GET', undefined, 'fp', '/files/../data')).status, 401);  // URL이 /data로 정리돼 시작 페이지 비밀번호로 막힘
assert.equal((await call('GET', undefined, 'fp', '/files/a%2Fb')).status, 404);
assert.equal((await call('GET', undefined, 'fp', '/files/nope')).status, 404);
assert.equal((await call('DELETE', undefined, 'fp', '/files/' + f.id)).status, 200);
assert.deepEqual(await (await call('GET', undefined, 'fp', '/files')).json(), []);
assert.equal(store.has('data'), true);  // 시작 페이지 내용은 그대로
console.log('worker ok');
