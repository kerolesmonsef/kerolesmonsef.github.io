(function () {
  'use strict';
  const R = window.Rules, $ = id => document.getElementById(id), KEY = 'message-road', calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let save = {}; try { save = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* private mode */ }
  save.stars = save.stars || {};
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } };
  const ask = new URLSearchParams(location.search).get('lang');
  let lang = window.TEXT[ask] ? ask : save.lang || 'en', T = window.TEXT[lang], S = R.create(0), mode = 'home', speed = 1, sound = save.sound !== false;
  let sel = { c: 'in', i: 0 }, picked = null, run = null, quiz = null, look = 0, token = 0;
  const esc = s => String(s).replace(/[&<>"]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]));
  const fill = (s, o) => s.replace(/\{(\w)\}/g, (_, k) => o[k]), lvl = () => T.levels[S.level], tag = b => esc(T.bricks[b.type][0]);
  const PATH = { road: 'GET /orders', check: 'POST /payments', translate: 'POST /payments', memory: 'POST /payments', fault: 'POST /payments' };

  let ac; const tone = (f, d, type, v) => { if (!sound) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(v || .04, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); } catch (e) { /* no audio */ } };
  const say = s => { $('say').textContent = s; };

  // ---- drawing the page ----
  function words() {
    document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'; document.title = T.title;
    $('home').textContent = T.home; $('lang').textContent = T.other; $('lang').lang = lang === 'ar' ? 'en' : 'ar'; $('sound').textContent = (sound ? '♪ ' : '× ') + T.sound; $('sound').setAttribute('aria-pressed', sound);
    $('levelName').textContent = (S.level + 1) + '. ' + lvl().name; $('contract').textContent = lvl().rule; $('coinLabel').textContent = T.coins; $('goal').textContent = fill(T.goal, { p: S.L.par });
    $('shelfTitle').textContent = fill(T.shelf, { b: R.BRICK, c: R.CALL }); $('logTitle').textContent = T.logs; $('retry').textContent = T.retry; $('hint').textContent = T.hint; $('queue').setAttribute('aria-label', T.queue);
    paint();
  }
  function paint() {
    const live = !!run; document.body.classList.toggle('running', live);
    $('board').innerHTML = S.L.canvases.map(c => {
      const list = S.flows[c], api = S.L.fixed && c !== 'shared', head = c === 'fault' ? T.fault : c === 'shared' ? T.shared : api ? 'POST /' + c : PATH[S.L.id] + ' · ' + T.in;
      const plus = i => `<button type="button" class="plus ${!live && sel.c === c && sel.i === i ? 'on' : ''}" data-c="${c}" data-i="${i}" ${live ? 'disabled' : ''} aria-label="${sel.c === c && sel.i === i ? T.sel : T.put}: ${esc(head)}, ${i + 1}">+</button>`;
      return `<div class="row ${c}"><b class="head">${esc(head)}</b><div class="lane"><span class="dot" data-start="${c}"></span>${plus(0)}${list.map((b, i) => brick(b, i, live) + plus(i + 1)).join('')}</div></div>`; }).join('');
    $('cards').innerHTML = R.palette(S).map(t => `<button type="button" class="brick ${R.BRICKS[t].cat}" draggable="${!live}" data-type="${t}" ${live ? 'disabled' : ''}><b>${esc(T.bricks[t][0])}</b><small>${esc(T.bricks[t][1])}</small></button>`).join('');
    $('backend').innerHTML = `<b>${T.backend}</b><small>${T.needs}: ${esc(lvl().back)}</small><em>${T.down}</em>`;
    $('play').textContent = live ? T.stop : T.open; $('speed').textContent = fill(T.speed, { n: speed }); $('retry').disabled = $('hint').disabled = live;
    $('codeBtn').textContent = $('code').hidden ? T.code : T.hideCode; $('codeBtn').setAttribute('aria-expanded', !$('code').hidden); if (!$('code').hidden) $('code').innerHTML = xml();
    if (!live) { $('coins').textContent = R.buildCost(S); logs([]); const q = R.requests(S)[look] || R.requests(S)[0]; context({ body: q.body, headers: q.headers || {}, vars: {}, props: {}, status: null }, fill(T.first, { n: q.id })); }
    queue();
  }
  function brick(b, i, live) {
    const on = picked === b.uid && !live;
    return `<div class="cell"><button type="button" class="brick ${R.BRICKS[b.type].cat} ${b.fixed ? 'fixed' : ''} ${on ? 'on' : ''}" data-uid="${b.uid}" draggable="${!live}" ${live ? 'disabled' : ''} aria-pressed="${on}"><b>${tag(b)}</b><small>${esc(b.fixed ? T.locked : T.bricks[b.type][1])}</small></button>${on ? `<span class="tip"><button type="button" data-mv="-1" aria-label="${T.left}">◀</button><button type="button" data-mv="1" aria-label="${T.right_}">▶</button>${b.fixed ? '' : `<button type="button" data-rm aria-label="${T.del}">✕</button>`}</span>` : ''}</div>`;
  }
  const brief1 = q => (q.api ? q.api + ' ' : '') + (q.body.amount !== undefined ? 'amount ' + q.body.amount : q.body.orderId !== undefined ? 'orderId ' + q.body.orderId : 'no amount');
  function queue() {
    $('queue').innerHTML = R.requests(S).map((q, i) => { const r = run && run.list[i], st = !run ? (i === look ? 'cur' : '') : i < run.n ? 'ok' : i > run.n ? '' : run.over ? (r.ok ? 'ok' : 'bad') : 'cur';
      return `<button type="button" class="who ${st}" data-q="${i}" ${run ? 'disabled' : ''} aria-pressed="${st === 'cur'}"><b>#${q.id}${st === 'ok' ? ' ✓' : st === 'bad' ? ' ✗' : ''}</b><small dir="ltr">${esc(brief1(q))}</small></button>`; }).join('');
  }
  const pairs = o => Object.entries(o).map(([k, v]) => `<span class="${v === null ? 'nil' : ''}"><i>${esc(k)}</i> ${esc(v === null ? 'null' : v)}</span>`).join('') || `<span class="none">${T.empty}</span>`;
  let before = {};
  function context(m, title) {
    const now = { body: pairs(m.body), headers: pairs(m.headers), notes: pairs(Object.assign({}, ...Object.entries(m.vars).map(([k, v]) => ({ ['vars.' + k]: v })), ...Object.entries(m.props).map(([k, v]) => ({ ['$ctx:' + k]: v })))), status: m.status === null ? '–' : String(m.status) };
    const cls = k => run && before[k] !== undefined && before[k] !== now[k] ? 'new' : '';
    $('env').innerHTML = `<h2 dir="auto">${T.env}</h2><p class="at" dir="auto">${title}</p><div class="paper ${cls('body')}"><label>${T.body}</label>${now.body}</div><div class="labels ${cls('headers')}"><label>${T.headers}</label>${now.headers}</div><div class="sticky ${cls('notes')}"><label>${T.memory}</label>${now.notes}</div><div class="stamp ${cls('status')} ${+now.status >= 400 ? 'err' : ''}"><label>${T.status}</label>${now.status}</div>`;
    before = now;
  }
  function logs(list) {
    $('logs').innerHTML = list.length ? list.slice(-12).map(l => `<p class="${l.level}"><b>${l.level}</b> ${esc(l.text)}</p>`).join('') : `<p class="none" dir="auto">${T.noLogs}</p>`; $('logs').scrollTop = 1e4;
  }

  // ---- the same flow as XML ----
  function xml() {
    const J = s => `<payloadFactory media-type="json" template-type="default">\n    <format>${s}</format>\n  </payloadFactory>`, ref = S.L.id;
    const X = { call: `<call>\n    <endpoint key="${ref === 'road' ? 'Orders' : ref === 'reuse' ? 'Core' : 'Payments'}_EP"/>\n  </call>`, respond: '<respond/>', loginfo: '<log category="INFO">\n    <message>${payload}</message>\n  </log>', logerr: '<log category="ERROR">\n    <message>${props.synapse.ERROR_MESSAGE}</message>\n  </log>',
      logcid: '<log category="INFO">\n    <message>cid=${headers["x-correlation-id"]} ${payload}</message>\n  </log>', logmask: '<log category="INFO">\n    <message>cid=${headers["x-correlation-id"]} card=****</message>\n  </log>',
      check: '<filter xpath="${not(exists(payload.amount))}">\n    <then> ...400 body, HTTP_SC, respond... </then>\n    <else/>\n  </filter>', tobackend: J('{"amt": ${payload.amount}}'), auth: '<header name="Authorization" scope="transport" value="Bearer ..."/>', tocaller: J('{"status": "PAID"}  // when ${payload.res} is 00'),
      varcust: '<variable name="customer" type="STRING" expression="${payload.customer}"/>', propcust: '<property name="customer" expression="${payload.customer}" scope="default"/>', outpayload: J('{"customer": "${payload.customer}", "status": "PAID"}'), outvars: J('{"customer": "${vars.customer}", "status": "PAID"}'),
      outctx: '<payloadFactory media-type="json">\n    <format>{"customer": "$1", "status": "PAID"}</format>\n    <args><arg evaluator="xml" expression="$ctx:customer"/></args>\n  </payloadFactory>', errbody: J('{"error": "service unavailable"}'), sc500: '<property name="HTTP_SC" value="500" scope="axis2"/>', seq: '<sequence key="Common_Seq"/>' };
    const box = (o, list, c) => `<b>${esc(o)}</b>\n${list.map(b => '  ' + esc(X[b.type])).join('\n') || '  '}\n<b>${esc(c)}</b>`;
    return S.L.canvases.map(c => c === 'fault' ? box('<faultSequence>', S.flows[c], '</faultSequence>') : c === 'shared' ? box('<sequence name="Common_Seq">', S.flows[c], '</sequence>') : (S.L.fixed ? `<mark>POST /${c}</mark>\n` : '') + box('<inSequence>', S.flows[c], '</inSequence>')).join('\n\n');
  }

  // ---- building ----
  function did(r, kind) { if (!r.ok) { say(T.why[r.why] || ''); tone(150, .15, 'square'); return false; } say(T.said[kind]); tone(kind === 'remove' ? 260 : 420, .08, 'triangle'); paint(); publish(); return true; }
  function add(type, c, i) { const r = R.act.add(S, type, c, i); if (r.ok) { sel = { c, i: i + 1 }; picked = null; } return did(r, 'add'); }
  function move(uid, c, i) { const f = R.find(S, uid), r = R.act.place(S, uid, c, i); if (r.ok) { picked = null; const g = R.find(S, uid); sel = { c: g.c, i: g.i + 1 }; } return f && did(r, 'move'); }
  function focus(q) { const n = $('board').querySelector(q); if (n) n.focus({ preventScroll: true }); }
  $('board').onclick = e => {
    if (run) return; const p = e.target.closest('.plus'), mv = e.target.closest('[data-mv]'), rm = e.target.closest('[data-rm]'), b = e.target.closest('[data-uid]');
    if (p) { sel = { c: p.dataset.c, i: +p.dataset.i }; picked = null; paint(); focus('.plus.on'); say(T.sel); }
    else if (mv) { if (did(R.act.shift(S, picked, +mv.dataset.mv), 'move')) { const g = R.find(S, picked); sel = { c: g.c, i: g.i + 1 }; paint(); focus(`[data-mv="${mv.dataset.mv}"]`); } }
    else if (rm) { const f = R.find(S, picked); if (did(R.act.remove(S, picked), 'remove')) { picked = null; sel = { c: f.c, i: f.i }; paint(); focus('.plus.on'); } }
    else if (b) { const id = +b.dataset.uid; picked = picked === id ? null : id; const f = R.find(S, id); sel = { c: f.c, i: f.i + 1 }; paint(); focus(`[data-uid="${id}"]`); }
    publish();
  };
  $('cards').onclick = e => { const b = e.target.closest('[data-type]'); if (b && !run) { const t = b.dataset.type; add(t, sel.c, sel.i); const n = $('cards').querySelector(`[data-type="${t}"]`); if (n) n.focus({ preventScroll: true }); } };
  $('queue').onclick = e => { const b = e.target.closest('[data-q]'); if (b && !run) { look = +b.dataset.q; paint(); $('queue').children[look].focus(); } };
  let drag = null;
  $('world').addEventListener('dragstart', e => { const b = e.target.closest('[data-type],[data-uid]'); if (!b || run) return; drag = b.dataset.type ? { type: b.dataset.type } : { uid: +b.dataset.uid }; e.dataTransfer.setData('text/plain', ''); $('board').classList.add('drag'); });
  $('world').addEventListener('dragend', () => { drag = null; $('board').classList.remove('drag'); });
  const near = e => { const row = e.target.closest('.row'); if (!row) return null; return [...row.querySelectorAll('.plus')].map(p => { const r = p.getBoundingClientRect(); return { p, d: Math.hypot(r.left + r.width / 2 - e.clientX, (r.top + r.height / 2 - e.clientY) * 2) }; }).sort((a, b) => a.d - b.d)[0].p; };
  $('board').addEventListener('dragover', e => { if (!drag) return; const p = near(e); if (!p) return; e.preventDefault(); $('board').querySelectorAll('.plus.over').forEach(n => n.classList.remove('over')); p.classList.add('over'); });
  $('board').addEventListener('drop', e => { if (!drag) return; const p = near(e), d = drag; drag = null; $('board').classList.remove('drag'); if (!p) return; e.preventDefault(); if (d.type) add(d.type, p.dataset.c, +p.dataset.i); else move(d.uid, p.dataset.c, +p.dataset.i); });

  // ---- playing a run back, step by step ----
  const wait = ms => new Promise(r => setTimeout(r, ms / speed));
  const spot = el => { const a = el.getBoundingClientRect(), b = $('world').getBoundingClientRect(); return { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2 }; };
  function fly(el, ms) { if (!el) return; const p = spot(el), L = $('letter'); L.style.transition = calm ? 'none' : `transform ${ms / speed}ms cubic-bezier(.5,.1,.4,1)`; L.style.transform = `translate(${p.x - 23}px,${p.y - 40}px)`; }
  async function play() {
    const me = ++token, res = R.open(S), shown = []; let calls = 0; picked = null; before = {};
    run = { n: 0, list: res.list }; mode = 'run'; say(''); paint(); $('code').hidden = true; publish();
    const L = $('letter'), base = R.buildCost(S), gone = () => me !== token;
    for (const r of res.list) {
      queue(); $('queue').children[run.n].scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: calm ? 'auto' : 'smooth' });
      L.hidden = false; L.className = 'letter'; L.textContent = '#' + r.q.id; fly($('queue').children[run.n], 0); void L.offsetWidth; await wait(180); if (gone()) return;
      const quick = run.n > 1 && r.ok && !r.q.down ? .6 : 1; let on = null;
      for (const s of r.trace) {
        if (on) { on.classList.remove('hit'); on = null; }
        if (s.t === 'end') break;
        const el = s.t === 'start' || s.t === 'fault' ? document.querySelector(`[data-start="${s.c}"]`) : s.t === 'backend' ? $('backend') : document.querySelector(`[data-uid="${s.uid}"]`);
        const ms = (s.t === 'backend' || s.t === 'back' ? 480 : 380) * quick;
        if (s.t === 'fault') { L.classList.add('shake'); tone(110, .4, 'sawtooth', .05); await wait(420); if (gone()) return; L.classList.remove('shake'); }
        fly(el, ms); await wait(ms); if (gone()) return;
        if (s.t === 'backend') { calls++; $('coins').textContent = base + calls * R.CALL; $('backend').classList.toggle('isdown', s.down); tone(s.down ? 120 : 330, .12, 'triangle'); await wait(240 * quick); $('backend').classList.remove('isdown'); if (gone()) return; continue; }
        on = el; el.classList.add('hit');
        const b = s.uid && R.find(S, s.uid).b; context(s.m, '#' + r.q.id + ' · ' + (s.t === 'fault' ? T.fault : b ? tag(b) : s.c === 'in' ? T.in : 'POST /' + s.c));
        if (s.log) { shown.push(s.log); logs(shown); } if (b) tone(500 + 30 * S.flows[s.c].indexOf(b), .05, 'sine', .02);
        await wait(300 * quick); if (gone()) return;
      }
      if (on) on.classList.remove('hit');
      if (r.answer) { L.classList.add(r.answer.status >= 400 ? 'no' : 'yes'); L.textContent = r.answer.status; fly($('queue').children[run.n], 420); await wait(440); if (gone()) return; }
      run.over = true; queue(); run.over = false;
      if (r.ok) { tone(620 + run.n * 25, .1); } else { L.classList.add('bad'); L.textContent = '✗'; tone(100, .5, 'sawtooth', .05); await wait(900); if (gone()) return; }
      run.n++; publish();
    }
    L.hidden = true; $('coins').textContent = res.coins;
    if (S.outcome === 'won') { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, .25), i * 110)); best(false); }
    if (S.outcome === 'playing') notice(); else result();
    publish();
  }
  function halt() { token++; run = null; $('letter').hidden = true; $('backend').classList.remove('isdown'); R.edit(S); mode = 'play'; paint(); publish(); }
  function best(q) { save.stars[S.level] = Math.max(save.stars[S.level] || 0, R.stars(S, q)); keep(); }

  // ---- sheets ----
  const starText = n => '★'.repeat(n) + '☆'.repeat(3 - n);
  function sheet(inner) { $('card').innerHTML = inner; $('sheet').hidden = false; for (const id of ['world', 'tools', 'bar']) $(id).inert = true; $('sheet').scrollTop = 0; $('card').focus({ preventScroll: true }); }
  function closeSheet() { $('sheet').hidden = true; for (const id of ['world', 'tools', 'bar']) $(id).inert = false; mode = 'play'; }
  function home() {
    if (run) halt(); mode = 'home';
    sheet(`<h1 id="cardTitle">${T.title}</h1><p>${esc(T.intro)}</p><p>${esc(T.legend)}</p><small>${esc(T.lesson)}</small>
      <ol class="shifts">${T.levels.map((l, i) => `<li><button type="button" data-go="${i}"><i>${i + 1}</i><span><b>${esc(l.name)}</b><small>${esc(l.topic)}</small></span><span class="stars" style="flex:none" aria-label="${save.stars[i] || 0}/3">${starText(save.stars[i] || 0)}</span></button></li>`).join('')}</ol>
      <div class="row2"><button type="button" class="act" data-lang>${T.other}</button></div>`);
  }
  function brief() {
    mode = 'brief'; const l = lvl();
    sheet(`<small>${esc(l.topic)}</small><h2 id="cardTitle">${S.level + 1}. ${esc(l.name)}</h2><p>${esc(l.brief)}</p><p class="rule">${esc(l.rule)}</p><p>${fill(T.starRule, { p: S.L.par })}</p>
      <div class="row2"><button type="button" class="go" data-setup>${T.start}</button><button type="button" class="act" data-home>${T.all}</button></div>`);
  }
  function notice() { mode = 'notice'; sheet(`<h2 id="cardTitle">${T.notice.title}</h2><p>${esc(T.notice.text)}</p><div class="row2"><button type="button" class="go" data-wave>${T.go}</button></div>`); }
  function result() {
    mode = 'result'; const won = S.outcome === 'won', l = lvl(), f = S.result.fail, n = R.stars(S, quiz === l.ok);
    const got = f && `<p class="got"><b>${T.got}:</b> <code dir="ltr">${f.answer ? f.answer.status + ' ' + esc(JSON.stringify(f.answer.body)) : T.nothing}</code></p>`;
    const q = won ? `<div class="quiz"><b>${T.quiz}</b><p>${esc(l.q)}</p>${l.a.map((a, i) => `<button type="button" data-quiz="${i}" ${quiz !== null ? 'disabled' : ''} class="${quiz === null ? '' : i === l.ok ? 'yes' : i === quiz ? 'no' : ''}"><bdi>${esc(a)}</bdi></button>`).join('')}<p role="status">${quiz === null ? '' : esc((quiz === l.ok ? T.right : T.wrong) + l.ex)}</p></div>` : '';
    const nextBtn = won && S.level < 5 ? `<button type="button" class="${quiz === null ? 'act' : 'go'}" data-go="${S.level + 1}">${T.next}</button>` : '';
    sheet(`<h2 id="cardTitle">${won ? T.won : fill(T.lost, { n: f.q.id })} ${won ? `<span class="stars big" aria-label="${n}/3">${starText(n)}</span>` : ''}</h2>
      ${won ? `<ul class="facts"><li>${fill(T.used, { p: S.L.par })}: <b>${S.result.coins}</b></li></ul><p class="mem">${T.remember}${esc(l.mem)}</p>` : `${got}<p>${esc(T.diag[f.why])}</p>`}${won && S.level === 5 ? `<p>${esc(T.finished)}</p>` : ''}
      ${q}<details><summary>${T.codeTitle}</summary><pre dir="ltr">${xml()}</pre></details>
      <div class="row2">${won ? nextBtn : `<button type="button" class="go" data-fix>${T.fix}</button>`}${won ? `<button type="button" class="act" data-again>${T.again}</button>` : ''}<button type="button" class="act" data-home>${T.all}</button></div>`);
  }
  function load(i) { token++; run = null; $('letter').hidden = true; S = R.create(i); quiz = null; look = 0; picked = null; sel = { c: S.L.canvases[0], i: 0 }; before = {}; $('code').hidden = true; words(); say(''); publish(); }
  function publish() {
    window.gameState = { outcome: S.outcome, mode, level: S.level + 1, wave: S.wave + 1, running: !!run, lastAction: S.last, flows: Object.fromEntries(Object.entries(S.flows).map(([c, f]) => [c, f.map(b => b.type)])),
      solutionKey: S.outcome === 'won' ? Object.values(S.flows).map(f => f.map(b => b.type).join('>')).join('|') : null, coins: S.result ? S.result.coins : R.buildCost(S), failure: S.result && S.result.fail ? { request: S.result.fail.q.id, why: S.result.fail.why } : null,
      payoff: { coinsLeft: S.L.par - (S.result ? S.result.coins : R.buildCost(S)) }, settlement: S.outcome === 'won' ? { coinsLeft: S.L.par - S.result.coins, stars: R.stars(S, quiz === lvl().ok) } : null };
  }

  $('play').onclick = () => run ? halt() : play();
  $('speed').onclick = () => { speed = speed === 1 ? 2 : speed === 2 ? 4 : speed === 4 ? .5 : 1; $('speed').textContent = fill(T.speed, { n: speed }); };
  $('retry').onclick = () => { load(S.level); mode = 'play'; say(T.setup); publish(); };
  $('hint').onclick = () => say(lvl().hint);
  $('codeBtn').onclick = () => { $('code').hidden = !$('code').hidden; $('code').innerHTML = xml(); $('codeBtn').textContent = $('code').hidden ? T.code : T.hideCode; $('codeBtn').setAttribute('aria-expanded', !$('code').hidden); };
  $('home').onclick = home;
  $('sound').onclick = () => { sound = !sound; save.sound = sound; keep(); $('sound').textContent = (sound ? '♪ ' : '× ') + T.sound; $('sound').setAttribute('aria-pressed', sound); };
  const swap = () => { if (run) halt(); lang = lang === 'en' ? 'ar' : 'en'; T = window.TEXT[lang]; save.lang = lang; keep(); words(); say(''); };
  $('lang').onclick = swap;
  $('card').onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if ('go' in d) { load(+d.go); brief(); } else if ('home' in d) { run = null; home(); } else if ('setup' in d) { closeSheet(); say(T.setup); focus('.plus.on'); } else if ('again' in d) { load(S.level); closeSheet(); say(T.setup); }
    else if ('fix' in d) { run = null; R.edit(S); closeSheet(); look = 0; paint(); $('play').focus(); } else if ('wave' in d) { run = null; R.nextWave(S); closeSheet(); look = 0; sel = { c: 'shared', i: S.flows.shared.length }; paint(); say(T.notice.title); }
    else if ('lang' in d) { swap(); home(); } else if ('quiz' in d) { quiz = +d.quiz; best(quiz === lvl().ok); result(); const f = $('card').querySelector('.quiz'); if (f) f.scrollIntoView({ block: 'nearest' }); } publish(); };
  addEventListener('keydown', e => { if (!$('sheet').hidden || run) return; if ((e.key === 'Delete' || e.key === 'Backspace') && picked && R.find(S, picked)) { e.preventDefault(); const f = R.find(S, picked); if (did(R.act.remove(S, picked), 'remove')) { picked = null; sel = { c: f.c, i: f.i }; paint(); focus('.plus.on'); } } });
  load(0); home(); publish();
})();
