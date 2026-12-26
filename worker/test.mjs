// 실행: node worker/test.mjs  (비밀번호 확인·충돌 처리·저장 번호)
import assert from 'node:assert/strict';
import worker from './index.js';

// Node에는 Cloudflare 전용 timingSafeEqual이 없어서 같은 뜻으로 채움
crypto.subtle.timingSafeEqual ||= (a, b) => Buffer.from(a).equals(Buffer.from(b));

const store = new Map();
const env = { PASSWORD: 'pw', KV: { get: async k => store.get(k) ?? null, put: async (k, v) => store.set(k, v) } };
const call = (method, body, pw = 'pw') => worker.fetch(new Request('https://x/', {
  method, body, headers: { Authorization: 'Bearer ' + pw, Origin: 'https://junai.kr' } }), env);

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
console.log('worker ok');
