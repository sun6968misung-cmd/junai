// 시작 페이지(start.html) 저장소: KV 하나에 JSON 한 덩어리, 비밀번호는 Worker secret PASSWORD
const ORIGINS = ['https://junai.kr', 'https://www.junai.kr', 'http://localhost:8000'];
const enc = new TextEncoder();
const sha = s => crypto.subtle.digest('SHA-256', enc.encode(s));

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin');
    const cors = {
      'Access-Control-Allow-Origin': ORIGINS.includes(origin) ? origin : ORIGINS[0],
      'Access-Control-Allow-Methods': 'GET, PUT',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Vary': 'Origin',
    };
    const res = (body, status = 200) => new Response(typeof body === 'string' ? body : JSON.stringify(body),
      { status, headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });

    const got = req.headers.get('Authorization') || '';
    if (!env.PASSWORD || !crypto.subtle.timingSafeEqual(await sha(got), await sha('Bearer ' + env.PASSWORD)))
      return res({ error: 'auth' }, 401);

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
