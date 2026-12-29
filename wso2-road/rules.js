/* Message Road: the mediation engine. Pure and deterministic, shared by the page and the tests.
   A flow is only a list of bricks. Every mistake (lost value, late check, silent fault) comes out of
   running that list on a real message, nothing is scripted per level. */
(function (root) {
  'use strict';
  const BRICK = 2, CALL = 3, MAX = 9;
  const clone = o => JSON.parse(JSON.stringify(o));

  // What each mediator does to the message context m. Return 'stop' to end the flow, 'fault' to fail.
  const BRICKS = {
    call: { cat: 'call', run: (m, x) => x.call(m) },
    respond: { cat: 'end', run: (m, x) => { x.answer = { status: m.status, body: clone(m.body) }; return 'stop'; } },
    loginfo: { cat: 'log', run: (m, x) => x.log('INFO', JSON.stringify(m.body), { about: x.calls ? 'answer' : 'request' }) },
    logerr: { cat: 'log', run: (m, x) => x.log('ERROR', 'ERROR_MESSAGE = ' + (m.props.ERROR_MESSAGE || ''), { about: m.props.ERROR_MESSAGE ? 'error' : 'nothing' }) },
    logcid: { cat: 'log', run: (m, x) => x.log('INFO', 'cid=' + (m.headers['x-correlation-id'] || '') + ' ' + JSON.stringify(m.body), { about: m.headers['x-correlation-id'] ? 'cid' : 'nocid', leak: !!m.body.card }) },
    logmask: { cat: 'log', run: (m, x) => x.log('INFO', 'cid=' + (m.headers['x-correlation-id'] || '') + ' card=****', { about: m.headers['x-correlation-id'] ? 'cid' : 'nocid' }) },
    check: { cat: 'flow', run: (m, x) => { if (m.body.amount !== undefined) return; m.body = { error: 'amount is required' }; m.status = 400; x.rejected = true; x.answer = { status: 400, body: clone(m.body) }; return 'stop'; } },
    tobackend: { cat: 'shape', run: m => { m.body = { amt: m.body.amount === undefined ? null : m.body.amount }; } },
    auth: { cat: 'shape', run: m => { m.headers.Authorization = 'Bearer ...'; } },
    tocaller: { cat: 'shape', run: m => { m.body = { status: m.body.res === '00' ? 'PAID' : null }; } },
    varcust: { cat: 'memory', run: m => { m.vars.customer = m.body.customer === undefined ? null : m.body.customer; } },
    propcust: { cat: 'memory', run: m => { m.props.customer = m.body.customer === undefined ? null : m.body.customer; } },
    outpayload: { cat: 'shape', run: m => out(m, m.body.customer) },
    outvars: { cat: 'shape', run: m => out(m, m.vars.customer) },
    outctx: { cat: 'shape', run: m => out(m, m.props.customer) },
    errbody: { cat: 'shape', run: m => { m.body = { error: 'service unavailable' }; } },
    sc500: { cat: 'memory', run: m => { m.status = 500; } },
    seq: { cat: 'flow', run: () => 'seq' }
  };
  function out(m, c) { m.body = { customer: c === undefined ? null : c, status: m.body.res === '00' ? 'PAID' : null }; }

  // ---- levels --------------------------------------------------------------
  const pay = (id, customer, amount) => ({ id, body: amount === undefined ? { customer } : { customer, amount } });
  const plain = { accepts: b => b.amt !== undefined && b.amt !== null, reply: () => ({ res: '00' }) };
  const door = (id, api, body) => ({ id, api, body, headers: { 'x-correlation-id': 'c-' + id } });
  const LEVELS = [
    { id: 'road', canvases: ['in'], palette: ['respond', 'loginfo', 'call'], needLog: 'answer', par: 22, wants: ['item'],
      waves: [[1, 2, 3, 4, 5].map(i => ({ id: i, body: { orderId: 100 + i } }))],
      backend: { accepts: () => true, reply: b => ({ orderId: b.orderId, item: ['lamp', 'chair', 'desk', 'clock', 'rug'][b.orderId % 5] }) } },
    { id: 'check', canvases: ['in'], palette: ['call', 'respond', 'check', 'loginfo'], par: 22, wants: ['status'],
      waves: [[pay(1, 'Mona', 50), pay(2, 'Ali', 20), pay(3, 'Sara'), pay(4, 'Omar', 75), pay(5, 'Huda'), pay(6, 'Adel', 10), pay(7, 'Nadia'), pay(8, 'Karim', 90)]],
      backend: { accepts: b => b.amount !== undefined, reply: () => ({ status: 'PAID' }) } },
    { id: 'translate', canvases: ['in'], palette: ['tocaller', 'varcust', 'call', 'auth', 'respond', 'tobackend'], par: 26, wants: ['status'], auth: true,
      waves: [[pay(1, 'Mona', 50), pay(2, 'Ali', 20), pay(3, 'Sara', 35), pay(4, 'Omar', 75), pay(5, 'Huda', 15)]], backend: plain },
    { id: 'memory', canvases: ['in'], palette: ['outpayload', 'call', 'varcust', 'outvars', 'respond', 'propcust', 'tobackend', 'outctx'], par: 26, wants: ['customer', 'status'],
      waves: [[pay(1, 'Mona', 50), pay(2, 'Ali', 20), pay(3, 'Sara', 35), pay(4, 'Omar', 75), pay(5, 'Huda', 15)]], backend: plain },
    { id: 'fault', canvases: ['in', 'fault'], palette: ['sc500', 'call', 'logerr', 'respond', 'errbody'], needLog: 'error', par: 37, wants: ['status'],
      waves: [[pay(1, 'Mona', 50), pay(2, 'Ali', 20), pay(3, 'Sara', 35), pay(4, 'Omar', 75), pay(5, 'Huda', 15), pay(6, 'Adel', 10), pay(7, 'Nadia', 60), pay(8, 'Karim', 90)]].map(w => w.map(r => Object.assign(r, { down: r.id >= 3 && r.id <= 5 }))),
      backend: { accepts: () => true, reply: () => ({ status: 'PAID' }) } },
    { id: 'reuse', canvases: ['cards', 'wallet', 'refunds', 'shared'], palette: ['check', 'logcid', 'seq'], late: ['logmask'], needLog: 'cid', par: 45, wants: ['status'],
      fixed: { cards: ['call', 'respond'], wallet: ['call', 'respond'], refunds: ['call', 'respond'] },
      waves: [
        [door(1, 'cards', { card: '4000-11', amount: 50 }), door(2, 'wallet', { card: '4000-12', amount: 20 }), door(3, 'refunds', { card: '4000-13', orderId: 7 }), door(4, 'cards', { card: '4000-14' }), door(5, 'wallet', { card: '4000-15', amount: 5 }), door(6, 'wallet', { card: '4000-16' })],
        [door(7, 'cards', { card: '4000-17', amount: 30 }), door(8, 'refunds', { card: '4000-18', orderId: 9 }), door(9, 'wallet', { card: '4000-19', amount: 80 }), door(10, 'cards', { card: '4000-20', amount: 12 }), door(11, 'refunds', { card: '4000-21', orderId: 3 }), door(12, 'wallet', { card: '4000-22', amount: 41 })]
      ],
      backend: { accepts: () => true, reply: () => ({ status: 'DONE' }) } }
  ];
  const isBad = (L, q) => q.api ? q.api !== 'refunds' && q.body.amount === undefined : L.id === 'check' && q.body.amount === undefined;

  // ---- state ---------------------------------------------------------------
  function create(index) {
    const L = LEVELS[index], S = { level: index, L, wave: 0, uid: 1, flows: {}, spent: 0, paid: [], runs: 0, outcome: 'playing', last: null, result: null };
    for (const c of L.canvases) S.flows[c] = ((L.fixed || {})[c] || []).map(t => { const b = { uid: S.uid++, type: t, fixed: true }; S.paid.push(b.uid); return b; });
    return S;
  }
  const palette = S => S.L.palette.concat(S.wave ? S.L.late || [] : []);
  const requests = S => S.L.waves[S.wave];
  const unpaid = S => Object.values(S.flows).flat().filter(b => !S.paid.includes(b.uid));
  const buildCost = S => S.spent + unpaid(S).length * BRICK;

  const ok = (S, a, v) => { S.last = { a, v: v === undefined ? null : v }; return { ok: true }; };
  const no = why => ({ ok: false, why });
  const find = (S, uid) => { for (const c of S.L.canvases) { const i = S.flows[c].findIndex(b => b.uid === uid); if (i >= 0) return { c, i, b: S.flows[c][i] }; } return null; };
  const act = {
    add(S, type, c, i) {
      if (!palette(S).includes(type) || !S.flows[c]) return no('none'); if (S.flows[c].length >= MAX) return no('max');
      if (type === 'seq' && c === 'shared') return no('loop');
      S.flows[c].splice(i === undefined ? S.flows[c].length : i, 0, { uid: S.uid++, type }); return ok(S, 'add', type);
    },
    remove(S, uid) { const f = find(S, uid); if (!f || f.b.fixed) return no('fixed'); S.flows[f.c].splice(f.i, 1); return ok(S, 'remove', f.b.type); },
    place(S, uid, c, i) {          // move a brick to position i of canvas c
      const f = find(S, uid); if (!f || !S.flows[c]) return no('none'); if (f.b.fixed && c !== f.c) return no('fixed');
      if (f.b.type === 'seq' && c === 'shared') return no('loop'); if (c !== f.c && S.flows[c].length >= MAX) return no('max');
      S.flows[f.c].splice(f.i, 1); if (c === f.c && i > f.i) i--; S.flows[c].splice(Math.max(0, i), 0, f.b); return ok(S, 'move', f.b.type);
    },
    shift(S, uid, d) { const f = find(S, uid); if (!f) return no('none'); const to = f.i + d; if (to < 0 || to >= S.flows[f.c].length) return no('edge'); return act.place(S, uid, f.c, d > 0 ? to + 1 : to); }
  };

  // ---- one request through the flow -------------------------------------------
  function send(S, q) {
    const L = S.L, m = { body: clone(q.body), headers: clone(q.headers || {}), vars: {}, props: {}, status: 200 }, trace = [];
    const x = { calls: 0, logs: [], answer: null, rejected: false, faulted: false, backend: null };
    const mark = (t, o) => trace.push(Object.assign({ t, m: clone(m) }, o));
    let here = null;
    x.log = (level, text, info) => { const l = Object.assign({ level, text }, info); x.logs.push(l); here = l; };
    x.call = m => {
      x.calls++; mark('backend', { down: !!q.down });
      if (q.down) { m.props.ERROR_MESSAGE = 'Connection refused'; return 'fault'; }
      const was = m.headers; m.headers = { 'Content-Type': 'application/json' };
      if (L.auth && !was.Authorization) { m.status = 401; m.body = { error: 'token missing' }; }
      else if (!L.backend.accepts(m.body)) { m.status = 400; m.body = { error: 'unknown format' }; }
      else { m.status = 200; m.body = L.backend.reply(m.body); }
      x.backend = m.status;
    };
    function run(c, back) {
      for (const b of S.flows[c]) {
        here = null; if (b.type === 'seq') { mark('brick', { c, uid: b.uid }); if (run('shared', b) === 'stop') return 'stop'; continue; }
        const n = trace.length, r = BRICKS[b.type].run(m, x);
        trace.splice(b.type === 'call' ? n : trace.length, 0, { t: 'brick', c, uid: b.uid, m: b.type === 'call' && trace[n] ? trace[n].m : clone(m), log: here });
        if (b.type === 'call' && r !== 'fault') mark('back', { c, uid: b.uid });
        if (r === 'stop') return 'stop'; if (r === 'fault') return 'fault';
      }
      return null;
    }
    const main = q.api || 'in'; mark('start', { c: main });
    if (run(main) === 'fault') { x.faulted = true; mark('fault', { c: 'fault' }); run('fault'); }
    const why = judge(S, q, x, m);
    mark('end', { ok: !why });
    return { q, ok: !why, why, trace, answer: x.answer, logs: x.logs, calls: x.calls };
  }

  // First broken promise for this request, named after its cause.
  function judge(S, q, x) {
    const L = S.L, a = x.answer, bad = isBad(L, q), main = q.api || 'in', flow = S.flows[main];
    if (!a) return x.faulted ? (S.flows.fault && S.flows.fault.length ? 'noAnswerFault' : 'emptyFault') : 'noAnswer';
    if (bad) { if (x.calls) return 'bothered'; if (!x.rejected) return 'noCall'; }
    else if (q.down) { if (!a.body.error) return 'noErrBody'; if (a.status !== 500) return 'lied'; }
    else {
      if (x.rejected) return x.calls ? 'checkLate' : 'checkShared';
      if (!x.calls) return 'noCall';
      if (x.backend === 401) return 'noAuth'; if (x.backend === 400) return 'badFormat';
      if (a.body.error) return 'faultInMain'; if (a.status !== 200) return 'scInMain';
      if (a.body.res) return 'raw';
      if (L.wants.some(k => a.body[k] === null || a.body[k] === undefined)) return a.body.customer === null ? 'lost' : 'badAnswer';
    }
    const need = L.needLog === 'error' ? q.down && 'error' : L.needLog;
    if (need && !x.logs.some(l => l.about === need)) {
      const all = flow.concat(x.faulted ? S.flows.fault : []), end = all.findIndex(b => b.type === 'respond');
      if (need !== 'error' && all.some((b, i) => i > end && end >= 0 && (/^log/.test(b.type) || b.type === 'seq'))) return 'afterRespond';
      if (need === 'error' && S.flows.fault.some((b, i, f) => b.type === 'logerr' && i > f.findIndex(z => z.type === 'respond'))) return 'afterRespond';
      if (x.logs.some(l => l.about === 'request')) return 'logEarly'; if (x.logs.some(l => l.about === 'nocid')) return 'cidLost';
      if (bad && all.some(b => /^log/.test(b.type) || b.type === 'seq')) return 'logSkipped';
      return need === 'error' ? 'noErrLog' : 'noLog';
    }
    if (S.wave && x.logs.some(l => l.leak)) return 'leak';
    return null;
  }

  // Sends the whole wave and stops at the first unhappy caller.
  function open(S) {
    const list = []; let calls = 0, fail = null; S.runs++;
    for (const q of requests(S)) { const r = send(S, q); list.push(r); calls += r.calls; if (!r.ok) { fail = r; break; } }
    const coins = buildCost(S) + calls * CALL;
    S.result = { list, fail, coins, calls }; S.last = { a: 'open', v: fail ? fail.why : 'ok' };
    S.outcome = fail ? 'lost' : S.wave + 1 < S.L.waves.length ? 'playing' : 'won';
    return S.result;
  }
  function nextWave(S) {            // keep the flow, pay for it, face the new rule
    S.spent = S.result.coins; unpaid(S).forEach(b => S.paid.push(b.uid)); S.wave++; S.result = null; S.outcome = 'playing'; return S;
  }
  const edit = S => { S.outcome = 'playing'; S.result = null; return S; };
  const stars = (S, quiz) => S.outcome !== 'won' ? 0 : 1 + (S.result.coins <= S.L.par ? 1 : 0) + (quiz ? 1 : 0);

  const api = { BRICKS, LEVELS, BRICK, CALL, MAX, create, palette, requests, isBad, act, find, send, open, nextWave, edit, stars, buildCost };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(typeof window !== 'undefined' ? window : globalThis);
