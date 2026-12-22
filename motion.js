(() => {
  const root = document.documentElement;
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const SVG = 'http://www.w3.org/2000/svg';
  let still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('js');

  /* A stage draws wires between [data-node] elements and moves dots along them.
     Paths come from live element positions, so any responsive layout works. */
  class Stage {
    constructor(el, edges) {
      this.el = el;
      this.svg = $('.wires', el);
      this.nodes = Object.fromEntries($$('[data-node]', el).map((node) => [node.dataset.node, node]));
      this.dots = [];
      this.timers = [];
      this.visible = false;
      this.edges = edges.map(([from, to]) => {
        const path = document.createElementNS(SVG, 'path');
        this.svg.append(path);
        return { from, to, path, length: 0 };
      });
      new ResizeObserver(() => this.layout()).observe(el);
      new IntersectionObserver(([entry]) => { this.visible = entry.isIntersecting; }).observe(el);
      this.layout();
    }

    layout() {
      const box = this.el.getBoundingClientRect();
      const centre = (name) => {
        const r = this.nodes[name].getBoundingClientRect();
        return [r.left - box.left + r.width / 2, r.top - box.top + r.height / 2];
      };
      this.edges.forEach((edge) => {
        const [ax, ay] = centre(edge.from);
        const [bx, by] = centre(edge.to);
        const mx = (ax + bx) / 2;
        const my = (ay + by) / 2;
        const bend = Math.abs(bx - ax) > Math.abs(by - ay) ? `${mx} ${ay} ${mx} ${by}` : `${ax} ${my} ${bx} ${my}`;
        edge.path.setAttribute('d', `M${ax} ${ay}C${bend} ${bx} ${by}`);
        edge.length = edge.path.getTotalLength();
      });
    }

    send(from, to, kind, ms, done) {
      const edge = this.edges.find((e) => (e.from === from && e.to === to) || (e.from === to && e.to === from));
      const el = document.createElementNS(SVG, 'circle');
      el.setAttribute('r', 5);
      el.setAttribute('class', `dot ${kind}`);
      this.svg.append(el);
      const dot = { edge, el, back: edge.from !== from, t: 0, ms, to, kind, done };
      this.place(dot);
      this.dots.push(dot);
    }

    /* Follow several hops in a row, then call done. */
    route(names, kind, ms, done) {
      const [from, to, ...rest] = names;
      this.send(from, to, kind, ms, () => (rest.length ? this.route([to, ...rest], kind, ms, done) : done && done()));
    }

    place(dot) {
      const p = dot.t * dot.t * (3 - 2 * dot.t);
      const { x, y } = dot.edge.path.getPointAtLength(dot.edge.length * (dot.back ? 1 - p : p));
      dot.el.setAttribute('cx', x);
      dot.el.setAttribute('cy', y);
    }

    after(ms, fn) { this.timers.push({ ms, fn }); }

    hit(name, kind) {
      const node = this.nodes[name];
      node.classList.add('hit');
      node.classList.toggle('bad', kind === 'bad');
      clearTimeout(node.hitTimer);
      node.hitTimer = setTimeout(() => node.classList.remove('hit', 'bad'), 280);
    }

    step(dt) {
      const due = [];
      this.timers = this.timers.filter((timer) => (timer.ms -= dt) > 0 || !due.push(timer));
      due.forEach((timer) => timer.fn());
      const arrived = [];
      this.dots = this.dots.filter((dot) => {
        dot.t = Math.min(1, dot.t + dt / (still ? 1 : dot.ms));
        if (dot.t < 1) { this.place(dot); return true; }
        dot.el.remove();
        arrived.push(dot);
        return false;
      });
      arrived.forEach((dot) => { this.hit(dot.to, dot.kind); if (dot.done) dot.done(); });
    }
  }

  const logger = (list, max) => (text, kind = '') => {
    const li = document.createElement('li');
    li.textContent = text;
    li.className = kind;
    list.append(li);
    while (list.children.length > max) list.firstChild.remove();
  };

  /* ---------- Hero ---------- */
  const hero = new Stage($('#hero-stage'), [['api', 'core'], ['core', 'cache'], ['core', 'data'], ['core', 'events']]);
  const heroLog = logger($('#hero-log'), 3);
  let heroCount = 0;
  const heroRequest = () => {
    const cached = heroCount++ % 3 === 2;
    heroLog('request received');
    hero.route(['api', 'core', 'cache'], '', 650, () => {
      heroLog(cached ? 'cache hit' : 'cache miss, reading data');
      const finish = () => {
        hero.send('core', 'api', 'reply', 650, () => heroLog('200 OK'));
        hero.send('core', 'events', 'event', 750, () => heroLog('event published'));
      };
      hero.route(cached ? ['cache', 'core'] : ['cache', 'core', 'data', 'core'], '', 600, finish);
    });
  };
  let heroWait = 500;
  hero.auto = (dt) => { if ((heroWait -= dt) <= 0) { heroRequest(); heroWait = 2300; } };

  /* ---------- Payment simulation ---------- */
  const consumers = ['ledger', 'notify', 'report'];
  const lab = new Stage($('#lab-stage'), [
    ['client', 'gateway'], ['gateway', 'service'], ['service', 'redis'], ['service', 'db'], ['db', 'kafka'],
    ...consumers.map((name) => ['kafka', name]),
  ]);
  const labLog = logger($('#lab-log'), 7);
  const stats = { ok: 0, limit: 0, dupe: 0 };
  const queues = Object.fromEntries(consumers.map((name) => [name, []]));
  const LIMIT = 4; // burst size, and payments allowed per second
  let bucket = LIMIT;
  let nextId = 1041;
  let lastPaid = null;
  let ledgerUp = true;
  let labWait = 700;
  let drainWait = 0;
  const seen = new Set();
  const lagEl = $('.lag', lab.el);
  lagEl.append(...Array.from({ length: 10 }, () => document.createElement('i')));

  const showStats = () => {
    const lag = queues.ledger.length;
    $('#st-ok').textContent = stats.ok;
    $('#st-limit').textContent = stats.limit;
    $('#st-dupe').textContent = stats.dupe;
    $('#st-lag').textContent = lag;
    [...lagEl.children].forEach((cell, i) => cell.classList.toggle('on', i < lag));
  };
  const explain = (text) => { $('#lab-explain').textContent = text; };

  const pay = (id = nextId++) => {
    lab.send('client', 'gateway', '', 550, () => {
      if (bucket < 1) {
        stats.limit++;
        labLog(`#${id} 429 too many requests`, 'bad');
        lab.send('gateway', 'client', 'bad', 550);
        return;
      }
      bucket--;
      lab.route(['gateway', 'service', 'redis'], '', 500, () => {
        if (seen.has(id)) {
          stats.dupe++;
          labLog(`#${id} key already used, returning first result`, 'good');
          lab.route(['redis', 'service', 'gateway', 'client'], 'reply', 480);
          return;
        }
        seen.add(id);
        lab.route(['redis', 'service', 'db'], '', 480, () => {
          stats.ok++;
          lastPaid = id;
          labLog(`#${id} payment and outbox row committed`, 'good');
          lab.route(['db', 'service', 'gateway', 'client'], 'reply', 480);
          lab.send('db', 'kafka', 'event', 700, () => {
            labLog(`#${id} payment.completed published`, 'event');
            consumers.forEach((name) => queues[name].push(id));
          });
        });
      });
    });
  };

  lab.always = (dt) => {
    bucket = Math.min(LIMIT, bucket + (dt / 1000) * LIMIT);
    if ((drainWait -= dt) <= 0) {
      drainWait = 200;
      consumers.forEach((name) => {
        if (!queues[name].length || (name === 'ledger' && !ledgerUp)) return;
        const id = queues[name].shift();
        lab.send('kafka', name, 'event', 650, () => { if (name === 'ledger') labLog(`#${id} posted to ledger`); });
      });
    }
    showStats();
  };
  lab.auto = (dt) => { if ((labWait -= dt) <= 0) { pay(); labWait = 1900; } };

  const actions = {
    send() {
      pay();
      explain('Each payment is checked against Redis, saved in PostgreSQL, then announced on Kafka for other services to pick up.');
    },
    retry() {
      if (lastPaid === null) {
        explain('Nothing has been paid yet. Send a payment first, then retry it.');
        return;
      }
      pay(lastPaid);
      explain(`Payment #${lastPaid} is being sent again with the same key. Redis has seen it, so the client gets the first result back and nobody is charged twice.`);
    },
    spike(button) {
      button.disabled = true;
      for (let i = 0; i < 40; i++) lab.after(i * 110, pay);
      lab.after(4600, () => { button.disabled = false; });
      explain(`About nine payments a second are arriving and the gateway lets ${LIMIT} through. The rest get a 429, so the database keeps a steady pace.`);
    },
    ledger(button) {
      ledgerUp = !ledgerUp;
      button.setAttribute('aria-pressed', String(!ledgerUp));
      button.textContent = ledgerUp ? 'Take ledger offline' : 'Bring ledger back';
      lab.nodes.ledger.classList.toggle('down', !ledgerUp);
      $('small', lab.nodes.ledger).textContent = ledgerUp ? 'online' : 'offline';
      labLog(ledgerUp ? 'ledger is back, catching up' : 'ledger went offline', ledgerUp ? 'good' : 'bad');
      explain(ledgerUp
        ? 'The ledger picks up where it stopped and works through everything Kafka kept for it. No event was lost.'
        : 'Payments still go through. Kafka keeps the ledger’s events until it returns, while the other services carry on.');
    },
  };
  $$('.lab-controls button').forEach((button) => button.addEventListener('click', () => actions[button.dataset.act](button)));

  /* ---------- Chat ---------- */
  const chat = new Stage($('#chat-stage'), [['a', 'hub'], ['hub', 'b']]);
  const chatLog = logger($('#chat-log'), 3);
  const other = { a: 'b', b: 'a' };
  const names = { a: 'Mona', b: 'Karim' };
  const typingTimers = {};
  let demo = true;

  const addMessage = (side, text, mine) => {
    const list = $('.msgs', chat.nodes[side]);
    const li = document.createElement('li');
    li.className = mine ? 'mine' : 'theirs';
    li.textContent = text;
    const tick = document.createElement('em');
    if (mine) li.append(tick);
    list.append(li);
    while (list.children.length > 8) list.firstChild.remove();
    return tick;
  };
  const setTyping = (side, on) => {
    clearTimeout(typingTimers[side]);
    $('.typing', chat.nodes[side]).classList.toggle('on', on);
    if (on) typingTimers[side] = setTimeout(() => setTyping(side, false), 1500);
  };
  const say = (side, text) => {
    const to = other[side];
    const tick = addMessage(side, text, true);
    tick.textContent = '…';
    chat.send(side, 'hub', '', 420, () => {
      tick.textContent = '✓';
      chatLog(`message.sent from ${names[side]}, saved and broadcast`);
      chat.send('hub', to, 'event', 420, () => {
        setTyping(to, false);
        addMessage(to, text, false);
        chat.route([to, 'hub', side], 'reply', 380, () => {
          tick.textContent = '✓✓';
          chatLog(`message.delivered to ${names[to]}`);
        });
      });
    });
  };
  let lastWhisper = 0;
  const whisper = (side) => {
    if (performance.now() - lastWhisper < 700) return;
    lastWhisper = performance.now();
    chat.route([side, 'hub', other[side]], 'reply', 260, () => setTyping(other[side], true));
  };
  const haltDemo = () => {
    chat.timers = [];
    $$('input', chat.el).forEach((input) => { input.value = ''; });
  };
  const stopDemo = () => {
    if (demo) haltDemo();
    demo = false;
  };
  ['a', 'b'].forEach((side) => {
    const input = $('input', chat.nodes[side]);
    input.addEventListener('focus', stopDemo);
    input.addEventListener('input', () => whisper(side));
    $('form', chat.nodes[side]).addEventListener('submit', (event) => {
      event.preventDefault();
      stopDemo();
      const text = input.value.trim();
      input.value = '';
      if (text) say(side, text);
    });
  });
  const script = [['a', 'Did the payment go through?'], ['b', 'Yes, confirmed a second ago'], ['a', 'That was fast'], ['b', 'Your turn, type something']];
  const play = (index) => {
    if (index === script.length) {
      chat.after(6000, () => { $$('.msgs', chat.el).forEach((list) => list.replaceChildren()); play(0); });
      return;
    }
    const [side, text] = script[index];
    const input = $('input', chat.nodes[side]);
    [...text].forEach((_, i) => chat.after(700 + i * 45, () => { input.value = text.slice(0, i + 1); whisper(side); }));
    chat.after(1000 + text.length * 45, () => { input.value = ''; say(side, text); play(index + 1); });
  };
  const restartDemo = () => {
    if (!demo) return;
    haltDemo();
    chat.dots.forEach((dot) => dot.el.remove());
    chat.dots = [];
    $$('.msgs', chat.el).forEach((list) => list.replaceChildren());
    if (still) {
      addMessage('a', script[0][1], true).textContent = '✓✓';
      addMessage('b', script[0][1], false);
    } else play(0);
  };
  restartDemo();

  /* ---------- One loop for everything ---------- */
  const stages = [hero, lab, chat];
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(50, now - last);
    last = now;
    stages.forEach((stage) => {
      if (!stage.visible) return;
      if (stage.auto && !still) stage.auto(dt);
      if (stage.always) stage.always(dt);
      stage.step(dt);
    });
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  document.fonts?.ready.then(() => stages.forEach((stage) => stage.layout()));

  /* ---------- Reveals and counters ---------- */
  const once = (elements, fn, options) => {
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      observer.unobserve(entry.target);
      fn(entry.target);
    }), options);
    elements.forEach((el) => observer.observe(el));
  };
  const revealed = $$('.intro-inner p,.section-head,.number,.lab-controls,.work-card,.bench a,.work-note,.chat-stage,.role,.about-layout>div,.contact-inner>div:not(.contact-bg)');
  revealed.forEach((el) => {
    el.classList.add('reveal');
    el.style.setProperty('--d', `${([...el.parentElement.children].indexOf(el) % 4) * 80}ms`);
  });
  once(revealed, (el) => {
    el.classList.add('in');
    // Drop the class afterwards so each element gets its own hover transition back.
    setTimeout(() => el.classList.remove('reveal', 'in'), 1100);
  }, { rootMargin: '0px 0px -8% 0px' });

  const latency = $('.latency');
  if (!still) latency.classList.add('start');
  once([latency], () => setTimeout(() => latency.classList.remove('start'), 300));
  once($$('[data-count]'), (el) => {
    if (still) return;
    const { count, from = 0, pre = '', post = '' } = el.dataset;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, Math.max(0, now - start) / 1600);
      el.textContent = pre + Math.round(+from + (count - from) * (1 - (1 - t) ** 3)) + post;
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  /* ---------- Experience line follows the scroll ---------- */
  const timeline = $('.timeline');
  const progress = () => {
    const box = timeline.getBoundingClientRect();
    const p = still ? 1 : Math.min(1, Math.max(0, (innerHeight * 0.65 - box.top) / box.height));
    timeline.style.setProperty('--p', p);
  };
  addEventListener('scroll', progress, { passive: true });
  addEventListener('resize', progress);

  /* ---------- Motion switch ---------- */
  const toggle = $('.motion-toggle');
  const applyMotion = () => {
    root.classList.toggle('still', still);
    toggle.textContent = still ? '▶' : '❚❚';
    toggle.setAttribute('aria-label', still ? 'Play motion' : 'Pause motion');
    toggle.title = still ? 'Play motion' : 'Pause motion';
    progress();
  };
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    still = !still;
    applyMotion();
    restartDemo();
  });
  applyMotion();
})();
