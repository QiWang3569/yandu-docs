(() => {
  'use strict';

  const stage = document.getElementById('stage');
  const cloud = document.getElementById('cloud');
  const ask = document.getElementById('ask');
  const askQuote = document.getElementById('askQuote');
  const choice = document.getElementById('choice');
  const choiceWord = document.getElementById('choiceWord');
  const think = document.getElementById('think');
  const live = document.getElementById('live');

  // 词云词表：增删改词只动这里。
  // s: pick | lg | md | sm | xs；tone: ink | green | gold | mute | line；f: serif | sans；pick: true 为点击后落到中心的词
  const WORDS = [
    { t: '时间管理', s: 'lg', tone: 'ink', f: 'serif' },
    { t: '文献综述', s: 'md', tone: 'green', f: 'serif' },
    { t: '课堂笔记', s: 'sm', tone: 'mute', f: 'sans' },
    { t: '期末突击', s: 'lg', tone: 'ink', f: 'serif' },
    { t: '错题整理', s: 'sm', tone: 'ink', f: 'serif' },
    { t: '小组作业', s: 'md', tone: 'green', f: 'serif' },
    { t: '外语陪练', s: 'sm', tone: 'mute', f: 'sans' },
    { t: '选课避雷', s: 'md', tone: 'ink', f: 'sans' },
    { t: '考研择校', s: 'md', tone: 'ink', f: 'sans' },
    { t: '学工任务', s: 'xs', tone: 'mute', f: 'sans' },
    { t: '转专业', s: 'sm', tone: 'mute', f: 'sans' },
    { t: '奖学金', s: 'md', tone: 'gold', f: 'serif' },
    { t: '校园百事通', s: 'sm', tone: 'green', f: 'sans' },
    { t: '考证打卡', s: 'xs', tone: 'mute', f: 'sans' },
    { t: '实验室', s: 'md', tone: 'green', f: 'sans' },
    { t: '自习室', s: 'sm', tone: 'ink', f: 'serif' },
    { t: '学分预警', s: 'xs', tone: 'mute', f: 'sans' },
    { t: '简历优化', s: 'md', tone: 'ink', f: 'sans' },
    { t: '模拟面试', s: 'sm', tone: 'mute', f: 'sans' },
    { t: '实习内推', s: 'md', tone: 'green', f: 'serif' },
    { t: '副业兼职', s: 'sm', tone: 'mute', f: 'sans' },
    { t: '职业测评', s: 'xs', tone: 'mute', f: 'sans' },
    { t: '大创比赛', s: 'sm', tone: 'gold', f: 'sans' },
    { t: '食堂吃什么', s: 'md', tone: 'gold', f: 'serif' },
    { t: '记账省钱', s: 'sm', tone: 'mute', f: 'sans' },
    { t: '课程表', s: 'md', tone: 'ink', f: 'sans' },
    { t: '二手交易', s: 'pick', tone: 'green', f: 'serif', pick: true },
    { t: '拼单', s: 'lg', tone: 'green', f: 'serif' },
    { t: '运动健身', s: 'md', tone: 'ink', f: 'serif' },
    { t: '穿搭建议', s: 'xs', tone: 'mute', f: 'sans' },
    { t: '宿舍收纳', s: 'xs', tone: 'mute', f: 'sans' },
    { t: '特种兵旅游', s: 'sm', tone: 'gold', f: 'sans' },
    { t: '失眠', s: 'xs', tone: 'mute', f: 'sans' },
    { t: '情绪树洞', s: 'md', tone: 'green', f: 'serif' },
    { t: '搭子匹配', s: 'sm', tone: 'ink', f: 'sans' },
    { t: '社恐破冰', s: 'sm', tone: 'mute', f: 'sans' },
    { t: '发帖文案', s: 'xs', tone: 'mute', f: 'sans' },
    { t: '早八唤醒', s: 'sm', tone: 'green', f: 'sans' },
    { t: '课程助手', s: 'lg', tone: 'ink', f: 'serif' },
    { t: '书籍资料', s: 'md', tone: 'green', f: 'serif' },
    { t: '校园导览', s: 'md', tone: 'ink', f: 'serif' },
    { t: '快递代取', s: 'sm', tone: 'mute', f: 'sans' },
    { t: '经验分享', s: 'lg', tone: 'green', f: 'serif' },
    { t: '组队招募', s: 'lg', tone: 'ink', f: 'serif' },
    { t: '助教答疑', s: 'sm', tone: 'green', f: 'sans' },
    { t: '失物招领', s: 'lg', tone: 'green', f: 'serif' },
  ];
  const PICK_TEXT = (WORDS.find((w) => w.pick) || { t: '二手交易' }).t;
  const ASK_TEXT = '利用智能体改善北大校园学习生活';
  const THINK_TEXT = '好实现，有市场？';

  const GRAV = 3400;
  const SPAWN_GAP = 0.06;
  const PI = Math.PI;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let pickEl = null;
  let flyerEl = null;
  let flying = false;
  let cloudScale = 1;
  let pendingRebuild = false;
  let fallbackTimer = 0;
  let resizeTimer = 0;
  let sim = null;
  let builtW = 0, builtH = 0;
  let cloudFell = false;

  function mulberry32(a) {
    return () => {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // 每个词 t0 起从“瓶口”抛出，抛物线翻滚到自己的位置，落地小弹几下；
  // 全部落定后，整层按到中心的距离做水波纹晃动并一直轻微浮动
  function evalAt(b, t, s) {
    const u = t - b.t0;
    if (u <= 0) return null;
    if (u <= b.tf) {
      return {
        x: b.x0 + b.vx0 * u,
        y: b.y0 + 0.5 * GRAV * u * u,
        rot: b.rest + b.spin * (u - b.tf),
      };
    }
    const dt = u - b.tf;
    let off = 0, tr = dt;
    for (const bn of b.bounce) {
      if (tr <= 0) break;
      if (tr < bn.dur) { off = bn.v * tr - 0.5 * GRAV * tr * tr; break; }
      tr -= bn.dur;
    }
    let x = b.x, y = b.y - off;
    let rot = b.rest + b.wob * Math.exp(-dt / 0.17) * Math.sin(dt * 16);
    const rt = t - s.ripT0;
    if (rt > 0) {
      const e = 0.22 + 0.78 * Math.exp(-rt / 1.6);
      const ph = b.dist * 0.037 - rt * 1.9 + b.phase;
      x += 4 * e * Math.sin(ph - 0.5);
      y -= 4 * e * Math.sin(ph);
      rot += 0.058 * e * Math.sin(ph + 0.7);
    }
    return { x, y, rot };
  }

  function paint(s, t) {
    for (const b of s.words) {
      const st = evalAt(b, t, s);
      if (!st) continue;
      if (b.el.style.visibility !== 'visible') b.el.style.visibility = 'visible';
      b.el.style.transform = 'translate3d(' + (st.x - b.w / 2).toFixed(1) + 'px,' + (st.y - b.h / 2).toFixed(1) + 'px,0) rotate(' + st.rot.toFixed(4) + 'rad)';
    }
  }

  function finish(s) {
    for (const b of s.words) {
      b.el.style.visibility = 'visible';
      b.el.style.transform = 'translate3d(' + (b.x - b.w / 2).toFixed(1) + 'px,' + (b.y - b.h / 2).toFixed(1) + 'px,0) rotate(' + b.rest.toFixed(4) + 'rad)';
    }
    if (sim === s) sim = null;
  }

  function frame(now) {
    const s = sim;
    if (!s) return;
    if (!s.last) s.last = now;
    let dt = (now - s.last) / 1000;
    s.last = now;
    if (dt > 0.1) dt = 0.1;
    s.t += dt;
    paint(s, s.t);
    s.raf = requestAnimationFrame(frame);
  }

  function stopSim() {
    if (sim && sim.raf) cancelAnimationFrame(sim.raf);
    sim = null;
  }

  function buildCloud(instant) {
    if (!instant) cloudFell = true;
    stopSim();
    cloud.textContent = '';
    cloud.style.transform = '';
    const mobile = window.innerWidth <= 760;
    const W = stage.clientWidth, H = stage.clientHeight;
    builtW = W; builtH = H;
    const edge = mobile ? 10 : 24;
    const gapX = mobile ? 8 : 12;
    const gapY = mobile ? 6 : 8;
    const floorY = H - (mobile ? 14 : 24);
    const cx = W / 2;
    const usable = W - edge * 2;
    const rand = mulberry32(20261221);
    const rrot = mulberry32(918273);

    const items = WORDS.map((w) => {
      const el = document.createElement('span');
      el.className = 'cloud-word f-' + w.f + ' c-' + w.s + ' t-' + w.tone + (w.pick ? ' cloud-word--pick' : '');
      el.textContent = w.t;
      if (w.pick) el.dataset.pick = '1';
      el.style.visibility = 'hidden';
      cloud.appendChild(el);
      const bw = el.offsetWidth || 40, bh = el.offsetHeight || 16;
      // 落定姿态：短词有一部分竖排，其余少量倾斜，多数持平
      let rot = 0;
      if (!w.pick) {
        const q = rrot();
        if (w.t.length <= 3) {
          if (q < 0.5) rot = (rrot() < 0.5 ? 1 : -1) * PI / 2;
          else if (q < 0.76) rot = (rrot() < 0.5 ? 1 : -1) * (0.10 + rrot() * 0.24);
        } else if (q < 0.3) {
          rot = (rrot() < 0.5 ? 1 : -1) * (0.08 + rrot() * 0.2);
        }
      }
      const cs = Math.abs(Math.cos(rot)), sn = Math.abs(Math.sin(rot));
      return { el, w, bw, bh, rot, fw: bw * cs + bh * sn, fh: bw * sn + bh * cs };
    });
    pickEl = cloud.querySelector('[data-pick]');

    // 底端铺成一层：找最窄的行宽上限，使行数最少且各行宽度尽量均匀
    const pickItem = items.find((it) => it.w.pick);
    const pack = (cap) => {
      const rows = [];
      const rest = pickItem ? items.filter((it) => it !== pickItem) : items.slice();
      if (pickItem) {
        // 「二手交易」固定在底行正中，其余词左右交替围在它两边
        const row = [pickItem];
        let rw = pickItem.fw, li = 0, ri = 0;
        while (rest.length && rw + gapX + rest[0].fw <= cap) {
          const it = rest.shift();
          if (li <= ri) { row.unshift(it); li += it.fw + gapX; }
          else { row.push(it); ri += it.fw + gapX; }
          rw += it.fw + gapX;
        }
        rows.push(row);
      }
      let cur = [], curW = 0;
      for (const it of rest) {
        const add = cur.length ? gapX + it.fw : it.fw;
        if (cur.length && curW + add > cap) { rows.push(cur); cur = []; curW = 0; }
        curW += cur.length ? gapX + it.fw : it.fw;
        cur.push(it);
      }
      if (cur.length) rows.push(cur);
      return rows;
    };
    let lo = Math.max(...items.map((it) => it.fw)), hi = usable;
    let rows = pack(hi);
    for (let k = 0; k < 24; k++) {
      const mid = (lo + hi) / 2;
      const r = pack(mid);
      if (r.length <= rows.length) { hi = mid; rows = r; } else lo = mid;
    }

    const slots = new Map();
    let rowBottom = floorY;
    for (const row of rows) {
      const rh = Math.max(...row.map((it) => it.fh));
      const rw = row.reduce((s, it) => s + it.fw, 0) + gapX * (row.length - 1);
      let x = cx - rw / 2;
      for (const it of row) {
        slots.set(it, { x: x + it.fw / 2, y: rowBottom - rh / 2 });
        x += it.fw + gapX;
      }
      rowBottom -= rh + gapY;
    }

    // 超出标题可用高度时整体等比缩小（缩放绕底边中点）
    let top = Infinity;
    for (const it of items) top = Math.min(top, slots.get(it).y - it.fh / 2);
    const quoteBottom = ask.offsetTop + ask.offsetHeight / 2;
    const avail = floorY - quoteBottom - (mobile ? 18 : 24);
    const sc = Math.min(1, Math.max(0.7, avail / Math.max(1, floorY - top)));
    cloudScale = sc;
    cloud.style.transformOrigin = '50% 100%';
    cloud.style.transform = sc < 0.999 ? 'scale(' + sc.toFixed(4) + ')' : '';

    // 倒出的顺序：自底行向上一行一行填，行内从中间向两边
    const order = [];
    for (const row of rows) {
      order.push(...[...row].sort((a, b) => Math.abs(slots.get(a).x - cx) - Math.abs(slots.get(b).x - cx)));
    }

    const mouthW = mobile ? Math.min(48, W * 0.12) : Math.min(W * 0.06, 84);
    const words = order.map((it, k) => {
      const { x, y } = slots.get(it);
      const bw = it.bw, bh = it.bh;
      let mx = cx + (rand() + rand() - 1) * mouthW;
      mx = Math.min(W - edge - bw / 2, Math.max(edge + bw / 2, mx));
      let y0 = -bh / 2 - 10 - rand() * 26;
      if (sc < 0.999) y0 = H + (y0 - H) / sc;
      const tf = Math.sqrt(Math.max(0.08, 2 * (y - y0) / GRAV));
      const vx0 = (x - mx) / tf;
      const turns = rand() < 0.45 ? 0 : (rand() < 0.5 ? 1 : -1);
      const spin = turns * PI * 2 / tf;
      const wob = (rand() < 0.5 ? 1 : -1) * (0.18 + rand() * 0.12);
      const bounce = [];
      let v = GRAV * tf * 0.17, acc = 0;
      for (let n = 0; n < 3 && v > 50; n++) {
        const dur = 2 * v / GRAV;
        bounce.push({ v, dur });
        acc += dur;
        v *= 0.17;
      }
      const t0 = 0.25 + k * SPAWN_GAP;
      return {
        el: it.el, w: bw, h: bh, x, y, x0: mx, y0, tf, vx0, rest: it.rot, spin, wob, bounce,
        dist: Math.hypot(x - cx, (y - floorY) * 0.55),
        phase: rand() * PI * 2,
        t0, end: t0 + tf + acc + 0.45,
      };
    });
    const dur = Math.max(...words.map((b) => b.end));
    const te = { words };
    if (reducedMotion.matches) {
      finish(te);
    } else {
      sim = { words, t: instant ? dur : 0, last: 0, dur, ripT0: dur, raf: 0 };
      sim.raf = requestAnimationFrame(frame);
    }
  }

  function textRect(el) {
    const range = document.createRange();
    range.selectNodeContents(el);
    return range.getBoundingClientRect();
  }

  function toChoice() {
    if (flying) return;
    const from = pickEl && pickEl.style.visibility === 'visible' ? pickEl.getBoundingClientRect() : null;

    stage.dataset.state = 'choice';
    ask.setAttribute('aria-hidden', 'true');
    choice.setAttribute('aria-hidden', 'false');
    think.setAttribute('aria-hidden', 'true');
    live.textContent = PICK_TEXT;

    if (!from || !from.width || reducedMotion.matches) return;
    const to = textRect(choiceWord);
    if (!to.width) return;

    flying = true;
    stage.classList.add('is-flying');

    const flyer = document.createElement('span');
    flyer.className = 'cloud-word f-serif c-pick t-green flyer';
    flyer.textContent = PICK_TEXT;
    flyer.setAttribute('aria-hidden', 'true');
    flyer.style.fontSize = (parseFloat(getComputedStyle(pickEl).fontSize) * cloudScale) + 'px';
    flyer.style.left = from.left + 'px';
    flyer.style.top = from.top + 'px';
    document.body.appendChild(flyer);
    flyerEl = flyer;

    const fr = textRect(flyer);
    const scale = to.height / fr.height;
    const dx = to.left - fr.left + (to.width - fr.width * scale) / 2;
    const dy = to.top - fr.top;

    const settle = () => {
      if (flyerEl !== flyer) return;
      clearTimeout(fallbackTimer);
      flyerEl = null;
      flying = false;
      flyer.remove();
      stage.classList.remove('is-flying');
    };

    const anim = flyer.animate(
      [
        { transform: 'translate(0px, 0px) scale(1)' },
        { transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(' + scale + ')' }
      ],
      { duration: 920, easing: 'cubic-bezier(.22, .72, .14, 1)', fill: 'forwards' }
    );
    anim.onfinish = settle;
    fallbackTimer = setTimeout(settle, 1700);
  }

  function toAsk() {
    clearTimeout(fallbackTimer);
    if (flyerEl) { flyerEl.remove(); flyerEl = null; }
    flying = false;
    stage.classList.remove('is-flying');
    stage.dataset.state = 'ask';
    ask.setAttribute('aria-hidden', 'false');
    choice.setAttribute('aria-hidden', 'true');
    think.setAttribute('aria-hidden', 'true');
    live.textContent = ASK_TEXT;
    if (pendingRebuild) {
      pendingRebuild = false;
      buildCloud(true);
    }
  }

  function toThink() {
    clearTimeout(fallbackTimer);
    if (flyerEl) { flyerEl.remove(); flyerEl = null; }
    flying = false;
    stage.classList.remove('is-flying');
    stage.dataset.state = 'think';
    ask.setAttribute('aria-hidden', 'true');
    choice.setAttribute('aria-hidden', 'true');
    think.setAttribute('aria-hidden', 'false');
    live.textContent = THINK_TEXT;
  }

  stage.addEventListener('click', () => {
    if (flying) return;
    const s = stage.dataset.state;
    if (s === 'ask') toChoice();
    else if (s === 'choice') toThink();
    else toAsk();
  });

  // 第二屏与其它页等高（一屏）：按视口高度缩放内部排版，避免它比别的页面高
  function setBgScale(vh) {
    const k = window.innerWidth <= 860 ? 1 : Math.max(.68, Math.min(1.1, vh / 950));
    document.documentElement.style.setProperty('--k', k.toFixed(3));
  }
  setBgScale(window.innerHeight);

  // 第 4 张幻灯片按顶部总结行的高度下移，紧贴总结行排布
  function syncGoalTop() {
    const c = document.getElementById('chain');
    const list = c && c.querySelector('.top-nodes');
    if (!c || !list) return;
    const wide = window.innerWidth > 860;
    const goal = c.querySelector('.step--goal .step-inner');
    const host = c.parentElement || c;
    host.style.setProperty('--nodes-h', (wide ? list.offsetHeight : 0) + 'px');
    host.style.setProperty('--goal-h', (wide && goal ? goal.scrollHeight : 0) + 'px');
  }
  syncGoalTop();

  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (!embedded) setBgScale(window.innerHeight);
      syncGoalTop();
      if (stage.clientWidth === builtW && stage.clientHeight === builtH) return;
      if (stage.dataset.state === 'choice') pendingRebuild = true;
      else buildCloud(true);
    }, 160);
  });

  // 被 index.html 以 iframe 串起时：舞台高度取父页面视口，并把整页高度报给父页面
  const embedded = window.parent !== window;
  // 串在长页里时首屏在视口外：先静态摆好，等滚到可见再让关键词掉下来
  buildCloud(embedded && 'IntersectionObserver' in window && !reducedMotion.matches);

  let lastReported = 0;
  function reportHeight() {
    if (!embedded) return;
    const bgEl = document.getElementById('bg');
    const h = stage.offsetHeight + (bgEl ? bgEl.offsetHeight : 0);
    if (h === lastReported) return;
    lastReported = h;
    window.parent.postMessage({ type: 'page-height', h }, '*');
  }
  if (embedded) {
    document.body.style.minHeight = '0';
    window.addEventListener('message', (e) => {
      const d = e.data;
      if (!d || d.type !== 'page-vh') return;
      const vh = Math.max(320, Math.round(d.vh));
      document.documentElement.style.setProperty('--u', (vh / 100) + 'px');
      stage.style.height = vh + 'px';
      setBgScale(vh);
      syncGoalTop();
      if (stage.clientWidth !== builtW || stage.clientHeight !== builtH) {
        if (stage.dataset.state === 'choice') pendingRebuild = true;
        else buildCloud(true);
      }
      reportHeight();
    });
    if ('ResizeObserver' in window) {
      const bgEl = document.getElementById('bg');
      if (bgEl) new ResizeObserver(reportHeight).observe(bgEl);
    }
    if ('IntersectionObserver' in window && !reducedMotion.matches) {
      const vio = new IntersectionObserver((entries) => {
        for (const en of entries) {
          if (!en.isIntersecting) continue;
          vio.disconnect();
          if (cloudFell || stage.dataset.state !== 'ask') return;
          buildCloud(false);
        }
      }, { threshold: 0.05 });
      vio.observe(stage);
    }
  }

  // 第二屏：滚动进入时浮现（仅在有 JS 时隐藏初始状态）
  document.documentElement.classList.add('js');
  const bgSec = document.getElementById('bg');
  if (bgSec) {
    const items = bgSec.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window) || reducedMotion.matches) {
      items.forEach((el) => el.classList.add('is-in'));
    } else {
      let n = 0;
      const io = new IntersectionObserver((entries) => {
        for (const en of entries) {
          if (!en.isIntersecting) continue;
          en.target.style.transitionDelay = Math.min(n++ * 45, 360) + 'ms';
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
      items.forEach((el) => io.observe(el));
    }
  }

  // 第二屏：左侧思维链（每步一张幻灯片）。点按后原文收起，总结版在原位（居中）出现再升到顶部，然后下一张出现；走完后右侧解除模糊
  const chain = document.getElementById('chain');
  if (chain && bgSec) {
    const steps = [...chain.querySelectorAll('.step')];
    const nodes = [...chain.querySelectorAll('.top-nodes > li')];
    const rightCol = bgSec.querySelector('.bg-right');
    const finaleEl = document.getElementById('finale');
    const last = steps.length - 1;
    const T_COLLAPSE = 280;
    const T_SHOW = 180;
    const T_LEAD = 140;
    const T_FLY = 340;
    let cur = 0;
    let busy = false;
    let review = 0;
    let finale = false;
    let lit = false;
    let timers = [];

    const commit = (n) => {
      cur = n;
      chain.dataset.step = String(n);
      const done = n === last && lit;
      bgSec.classList.toggle('is-done', done);
      if (rightCol) rightCol.setAttribute('aria-hidden', String(!done));
      if (n === last) nodes.forEach((li) => li.classList.remove('is-dim'));
      syncGoalTop();
    };

    const jump = (n) => {
      timers.forEach(clearTimeout);
      timers = [];
      busy = false;
      review = 0;
      finale = false;
      lit = false;
      chain.classList.remove('is-review');
      bgSec.classList.remove('is-finale');
      if (finaleEl) finaleEl.setAttribute('aria-hidden', 'true');
      n = Math.max(0, Math.min(last, n));
      steps.forEach((s, i) => { s.dataset.state = i < n ? 'done' : i === n ? 'active' : 'idle'; });
      nodes.forEach((li, i) => {
        li.classList.remove('is-center', 'is-enter', 'no-anim');
        li.hidden = i >= n;
        li.classList.toggle('is-dim', i < n && n !== last);
      });
      commit(n);
    };

    // 目标页出现后再点一下，右栏才亮起
    const lightUp = () => {
      lit = true;
      bgSec.classList.add('is-done');
      if (rightCol) rightCol.setAttribute('aria-hidden', 'false');
    };

    // 走完后再次点击：先回看「北大校内交易特点」，再回到最后一张（操作懒人友好）
    const enterReview = (stepIndex) => {
      timers.forEach(clearTimeout);
      timers = [];
      busy = false;
      review = stepIndex;
      finale = false;
      bgSec.classList.remove('is-finale');
      if (finaleEl) finaleEl.setAttribute('aria-hidden', 'true');
      chain.classList.add('is-review');
      chain.dataset.step = String(stepIndex);
      steps.forEach((s, i) => { s.dataset.state = i === stepIndex ? 'active' : 'idle'; });
      nodes.forEach((li) => {
        li.classList.remove('is-center', 'is-enter', 'no-anim', 'is-dim');
        li.hidden = false;
      });
      syncGoalTop();
    };

    // 回看后再点击：背景全部虚化，出现收尾大字
    const enterFinale = () => {
      timers.forEach(clearTimeout);
      timers = [];
      busy = false;
      finale = true;
      chain.dataset.step = 'finale';
      bgSec.classList.add('is-finale');
      if (finaleEl) finaleEl.setAttribute('aria-hidden', 'false');
    };

    const advance = () => {
      if (busy) return;
      if (finale) { jump(last); return; }
      if (review === 1) { enterReview(last); return; }
      if (review) { enterFinale(); return; }
      if (cur >= last) {
        if (!lit) { lightUp(); return; }
        enterReview(1);
        return;
      }
      if (reducedMotion.matches) { jump(cur + 1); return; }
      const k = cur;
      const next = k + 1;
      const li = nodes[k];
      const btn = li.querySelector('.step-node');
      busy = true;
      steps[k].dataset.state = 'done';
      timers.push(setTimeout(() => {
        li.hidden = false;
        const c = chain.getBoundingClientRect();
        const b = btn.getBoundingClientRect();
        const dy = Math.round(c.top + (c.height - b.height) / 2 - b.top);
        btn.style.setProperty('--fly-y', dy + 'px');
        li.classList.add('is-center', 'is-enter', 'no-anim');
        void btn.offsetWidth;
        requestAnimationFrame(() => requestAnimationFrame(() => {
          li.classList.remove('no-anim');
          li.classList.remove('is-enter');
        }));
      }, T_COLLAPSE));
      timers.push(setTimeout(() => {
        li.classList.remove('is-center');
      }, T_COLLAPSE + T_SHOW));
      timers.push(setTimeout(() => {
        if (next !== last) li.classList.add('is-dim');
      }, T_COLLAPSE + T_SHOW + T_FLY));
      timers.push(setTimeout(() => {
        steps[next].dataset.state = 'active';
        commit(next);
        busy = false;
      }, T_COLLAPSE + T_SHOW + T_LEAD));
    };

    jump(0);
    bgSec.addEventListener('click', (e) => {
      const node = e.target.closest('.step-node');
      if (node) {
        const i = nodes.indexOf(node.closest('li'));
        if (i >= 0 && i < cur) jump(i);
        return;
      }
      advance();
    });
  }
})();
