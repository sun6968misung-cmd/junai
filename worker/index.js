// 시작 페이지(start.html) 저장소: KV 하나에 JSON 한 덩어리, 비밀번호는 Worker secret PASSWORD
// 자료실(files.html): /files 아래, 파일마다 KV 'f:<id>'(메타데이터에 이름·종류·크기), 비밀번호는 secret FILES_PASSWORD
const ORIGINS = ['https://junai.kr', 'https://www.junai.kr', 'http://localhost:8000'];
const enc = new TextEncoder();
const sha = s => crypto.subtle.digest('SHA-256', enc.encode(s));
const authed = async (req, pw) => !!pw &&
  crypto.subtle.timingSafeEqual(await sha(req.headers.get('Authorization') || ''), await sha('Bearer ' + pw));

// 받는 종류는 확장자로만 정함 (HTML·SVG처럼 스크립트가 도는 파일은 안 받음)
const TYPES = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp',
  pdf: 'application/pdf', csv: 'text/csv; charset=utf-8', xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};
const MAX = 20 * 1024 * 1024;  // KV 값 한도가 25 MiB

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin');
    const cors = {
      'Access-Control-Allow-Origin': ORIGINS.includes(origin) ? origin : ORIGINS[0],
      'Access-Control-Allow-Methods': 'GET, PUT, POST, DELETE',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Name',
      'Vary': 'Origin',
    };
    const res = (body, status = 200) => new Response(typeof body === 'string' ? body : JSON.stringify(body),
      { status, headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });

    const path = new URL(req.url).pathname;
    if (path === '/files' || path.startsWith('/files/')) {
      if (!await authed(req, env.FILES_PASSWORD)) return res({ error: 'auth' }, 401);
      return files(req, env, path.slice(7), res, cors);
    }

    if (!await authed(req, env.PASSWORD)) return res({ error: 'auth' }, 401);

    const cur = (await env.KV.get('data')) || '{"rev":0}';
    if (req.method === 'GET') return res(cur);
    if (req.method !== 'PUT') return res({ error: 'method' }, 405);

    const text = await req.text();
    if (text.length > 1_000_000) return res({ error: 'too big' }, 413);
    let next;
    try { next = JSON.parse(text); } catch { return res({ error: 'json' }, 400); }
    if (!next || typeof next !== 'object' || Array.isArray(next)) return res({ error: 'json' }, 400);
    // 다른 기기가 먼저 저장했으면 덮어쓰지 않고 최신을 돌려줌
    // shortcut: KV는 지역 간 반영이 최대 60초 늦을 수 있음, 동시 수정이 잦아지면 Durable Object로
    if (next.rev !== JSON.parse(cur).rev) return res(cur, 409);
    next.rev = (next.rev || 0) + 1;
    const out = JSON.stringify(next);
    await env.KV.put('data', out);
    return res(out);
  },
};

async function files(req, env, id, res, cors) {
  if (!id) {
    if (req.method === 'GET') {
      const out = [];
      let cursor;
      do {
        const r = await env.KV.list({ prefix: 'f:', cursor });
        out.push(...r.keys.map(k => ({ id: k.name.slice(2), ...k.metadata })));
        cursor = r.list_complete ? null : r.cursor;
      } while (cursor);
      return res(out);
    }
    if (req.method !== 'POST') return res({ error: 'method' }, 405);
    let name;
    try { name = decodeURIComponent(req.headers.get('X-Name') || '').trim().slice(-150); } catch { name = ''; }
    const type = TYPES[name.split('.').pop().toLowerCase()];
    if (!name || !type) return res({ error: 'type' }, 415);
    if (+req.headers.get('Content-Length') > MAX) return res({ error: 'too big' }, 413);
    const body = await req.arrayBuffer();
    if (body.byteLength > MAX) return res({ error: 'too big' }, 413);
    if (!body.byteLength) return res({ error: 'empty' }, 400);
    const meta = { name, type, size: body.byteLength, at: Date.now() };
    const nid = meta.at.toString(36) + '-' + crypto.randomUUID().slice(0, 8);
    await env.KV.put('f:' + nid, body, { metadata: meta });
    return res({ id: nid, ...meta });
  }
  if (!/^[\w-]{1,40}$/.test(id)) return res({ error: 'not found' }, 404);
  if (req.method === 'DELETE') { await env.KV.delete('f:' + id); return res({ ok: true }); }
  if (req.method !== 'GET') return res({ error: 'method' }, 405);
  const { value, metadata } = await env.KV.getWithMetadata('f:' + id, 'arrayBuffer');
  if (!value) return res({ error: 'not found' }, 404);
  return new Response(value, { headers: { ...cors, 'Content-Type': metadata.type,
    'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
}
