(() => {
  'use strict';

  const root = document.documentElement;
  const page = document.getElementById('hl') || document.querySelector('.hl');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // 与其余页面等高（一屏）：按视口高度缩放内部排版
  function setScale(vh) {
    const k = window.innerWidth <= 860 ? 1 : Math.max(.68, Math.min(1.1, vh / 950));
    root.style.setProperty('--k', k.toFixed(3));
  }
  setScale(window.innerHeight);

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (!embedded) setScale(window.innerHeight);
    }, 160);
  });

  // 浮现：仅在有 JS 时隐藏初始状态
  root.classList.add('js');
  const items = page ? page.querySelectorAll('.reveal') : [];
  if (!('IntersectionObserver' in window) || reducedMotion.matches) {
    items.forEach((el) => el.classList.add('is-in'));
  } else {
    let n = 0;
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        en.target.style.transitionDelay = Math.min(n++ * 90, 360) + 'ms';
        en.target.classList.add('is-in');
        io.unobserve(en.target);
      }
    }, { threshold: 0.08 });
    items.forEach((el) => io.observe(el));
  }

  // p1：按钮在首页截图与可交互架构图之间切换
  const swap = document.getElementById('figSwap');
  const swapBtn = document.getElementById('figToggle');
  if (swap && swapBtn) {
    swapBtn.addEventListener('click', () => {
      const on = swap.classList.toggle('is-arch');
      swapBtn.setAttribute('aria-pressed', String(on));
      swapBtn.textContent = on ? '查看主页' : '查看结构图';
    });
  }

  // p2：结构图卡牌正反面翻转（点击 / 回车 / 空格），背面是功能简介
  for (const card of document.querySelectorAll('.flip-card')) {
    const flip = () => {
      const on = card.classList.toggle('is-flipped');
      card.setAttribute('aria-pressed', String(on));
    };
    card.addEventListener('click', flip);
    card.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      flip();
    });
  }

  // 被 index.html 以 iframe 串起时：高度取父页面视口，并把整页高度报给父页面
  const embedded = window.parent !== window;
  let lastReported = 0;
  function reportHeight() {
    if (!embedded || !page) return;
    const h = page.offsetHeight;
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
      root.style.setProperty('--u', (vh / 100) + 'px');
      setScale(vh);
      reportHeight();
    });
    if ('ResizeObserver' in window && page) new ResizeObserver(reportHeight).observe(page);
  }
  reportHeight();
  window.addEventListener('load', reportHeight);
})();

(() => {
  'use strict';

  const root = document.documentElement;
  const sim = document.getElementById('sim');
  const stage = document.getElementById('simStage');
  if (!sim || !stage) return;
  const page = document.getElementById('hl');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const tagEl = document.getElementById('simTag');
  const backBtn = document.getElementById('simBack');
  const replayBtn = document.getElementById('simReplay');
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const ICONS = {
    sparkles: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/><path d="M4 17v2"/><path d="M5 18H3"/>',
    'arrow-right': '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    'map-pin': '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
    bell: '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
    heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    'arrow-down-up': '<path d="m3 16 4 4 4-4"/><path d="M7 20V4"/><path d="m21 8-4-4-4 4"/><path d="M17 4v16"/>',
    'trash-2': '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><path d="M10 11v6"/><path d="M14 11v6"/>',
    pause: '<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>',
    'circle-help': '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
    'layout-grid': '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
    'book-open': '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
    monitor: '<rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/>',
    bike: '<circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/>',
    lamp: '<path d="M8 2h8l2 10H6z"/><path d="M12 12v10"/><path d="M8 22h8"/>',
    shirt: '<path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  };

  const ART_BG = {
    mouse: '#e5e6df', books: '#ebe1d1', bike: '#e1e8dd', lamp: '#e6e5db',
    monitor: '#dce4e1', bag: '#f1e4d8', headphones: '#e4e1e8', shelf: '#e8ddcf', racket: '#e2e8e0',
  };

  function artSvg(art, id) {
    let body;
    if (art === 'mouse') {
      body = `<g transform="rotate(-25 180 130)">
        <path d="M139 59c18-26 64-17 83 13 17 26 28 76 14 111-13 31-77 39-99 7-23-33-20-99 2-131Z" fill="url(#${id})"/>
        <path d="M177 48c-8 48-5 77 9 107m-54-27c32 5 62-2 95-17" stroke="#929992" stroke-width="1.2" fill="none"/>
        <rect x="170" y="69" width="13" height="33" rx="6" fill="#111a17"/>
        <path d="m145 156 1 35" stroke="#889088" stroke-width="3"/>
        <text x="180" y="183" font-size="11" fill="#aeb5ab" text-anchor="middle">logi</text>
      </g>`;
    } else if (art === 'books') {
      body = `<g transform="rotate(-12 180 140)">
        <path d="M88 92h166v127H88z" fill="#345852"/>
        <path d="M96 209h158v9H96z" fill="#e9e6d8"/>
        <path d="M112 52h133v148H112z" fill="#e8bb71"/>
        <path d="M120 190h125v10H120z" fill="#fff8e9"/>
        <path d="M121 52v138" stroke="#c5934d"/>
        <text x="140" y="104" font-size="20" fill="#534b37" font-family="serif">高等数学</text>
        <text x="143" y="127" font-size="8" fill="#70634b">MATHEMATICS</text>
        <path d="m147 163 17-24 11 15 22-9 19 17" fill="none" stroke="#866f49"/>
        <text x="140" y="183" font-size="7" fill="#866f49">知识，传递给下一个你</text>
      </g>`;
    } else if (art === 'bike') {
      body = `<g fill="none" stroke-linecap="round">
        <circle cx="91" cy="177" r="49" stroke="#444e45" stroke-width="7"/>
        <circle cx="270" cy="177" r="49" stroke="#444e45" stroke-width="7"/>
        <circle cx="91" cy="177" r="43" stroke="#a7b1a0"/>
        <circle cx="270" cy="177" r="43" stroke="#a7b1a0"/>
        <path d="m91 177 47-71 40 71H91l125-80 54 80m-132-71h87m-48 71-26-91m59 8-8-18 21-8" stroke="#7b9a76" stroke-width="7"/>
        <path d="M135 85h32m37-11 26-7" stroke="#333e35" stroke-width="7"/>
        <circle cx="178" cy="177" r="12" stroke="#333e35" stroke-width="3"/>
        <path d="m179 177 15 14h10" stroke="#333e35" stroke-width="3"/>
      </g>`;
    } else if (art === 'lamp') {
      body = `<g>
        <ellipse cx="174" cy="217" rx="62" ry="13" fill="#bbbdaf"/>
        <ellipse cx="174" cy="211" rx="62" ry="13" fill="#fafbf0"/>
        <path d="m171 209 17-114 54-28" fill="none" stroke="#f7f7ef" stroke-width="10"/>
        <circle cx="188" cy="95" r="8" fill="#acb39f"/>
        <path d="m190 59 67 9-6 25-70-10z" fill="#f8f8f1"/>
        <path d="m183 84 68 9-39 99-105-13z" fill="#fffedb" opacity=".3"/>
        <path d="m183 84 68 9" stroke="#dddcca" stroke-width="3"/>
      </g>`;
    } else if (art === 'monitor') {
      body = `<g>
        <path d="M165 170h31v47h-31z" fill="#899c97"/>
        <path d="m138 219 85 1-12 6h-93z" fill="#697e77"/>
        <rect x="54" y="43" width="253" height="148" rx="8" fill="#37483f"/>
        <rect x="62" y="51" width="237" height="130" rx="3" fill="#779d8e"/>
        <path d="M62 153 148 76l38 52 36-31 77 64v20H62z" fill="#b9cbbb"/>
        <path d="M62 155 125 117l75 64H62z" fill="#d9deca"/>
        <circle cx="248" cy="79" r="14" fill="#e9dec3"/>
        <text x="175" y="189" font-size="7" fill="#c7d0c9">DELL</text>
      </g>`;
    } else if (art === 'bag') {
      body = `<g transform="rotate(8 180 130)">
        <path d="M144 92V67a36 36 0 0 1 72 0v25" stroke="#b2a184" stroke-width="12" fill="none"/>
        <path d="m112 80 132 4 14 137-159-1z" fill="#f8efd9" stroke="#d4c4a7" stroke-width="2"/>
        <path d="m113 81-8 134m136-132 10 134" stroke="#e1d3b5"/>
        <circle cx="179" cy="147" r="31" fill="none" stroke="#486e5b"/>
        <path d="m150 157 57-14m-34 24 4-49 14 47m-38-15 51 3" fill="none" stroke="#486e5b"/>
        <text x="150" y="196" font-size="9" fill="#486e5b" letter-spacing="4">燕园记忆</text>
      </g>`;
    } else if (art === 'headphones') {
      body = `<g transform="rotate(-12 180 130)">
        <path d="M113 155V111a65 65 0 0 1 130 0v44" fill="none" stroke="#494a50" stroke-width="22"/>
        <path d="M115 114a63 63 0 0 1 126 0" fill="none" stroke="#77757d" stroke-width="5"/>
        <rect x="97" y="133" width="41" height="76" rx="19" fill="#4e4d56"/>
        <rect x="222" y="133" width="41" height="76" rx="19" fill="#4e4d56"/>
        <path d="M127 145v50m105-50v50" stroke="#27282e" stroke-width="8"/>
      </g>`;
    } else {
      body = `<g>
        <path d="m100 105 80-43 80 43v96l-80 35-80-35z" fill="#b1bd9d"/>
        <path d="m100 105 80 38 80-38m-80 38v93" stroke="#728866" fill="none" stroke-width="3"/>
      </g>`;
    }
    return `<svg class="product-art" viewBox="0 0 360 260" aria-hidden="true" style="background:${ART_BG[art] || '#ece9e1'}">
      <defs>
        <linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#676f68"/><stop offset="1" stop-color="#252d2a"/></linearGradient>
        <filter id="${id}s"><feGaussianBlur stdDeviation="7"/></filter>
      </defs>
      <ellipse cx="180" cy="222" rx="91" ry="9" fill="#425348" opacity=".14" filter="url(#${id}s)"/>
      ${body}
    </svg>`;
  }

  const HOME_ITEMS = [
    { title: '燕园限定 · 湖畔帆布包', cond: '全新', price: '28', campus: '燕园', ago: '25 天前', art: 'bag', tags: ['帆布包', '周边'] },
    { title: '索尼 WH-1000XM4 头戴耳机', cond: '9成新', price: '650', campus: '燕园', ago: '25 天前', art: 'headphones', tags: ['耳机', '无线'] },
    { title: '罗技 MX Master 3S 静音鼠标', cond: '95新', price: '280', campus: '万柳', ago: '24 天前', art: 'mouse', tags: ['鼠标', '静音', '无线'] },
    { title: '米家台灯 1S · 自习好搭子', cond: '95新', price: '65', campus: '万柳', ago: '24 天前', art: 'lamp', tags: ['台灯', '宿舍'] },
    { title: '高等数学 · 同济第七版（上下册）', cond: '9成新', price: '35', campus: '燕园', ago: '25 天前', art: 'books', tags: ['高数', '教材'] },
    { title: '捷安特 Escape 校园通勤车', cond: '8成新', price: '480', campus: '医学部', ago: '24 天前', art: 'bike', tags: ['自行车', '通勤'] },
    { title: 'Dell 24 英寸显示器', cond: '9成新', price: '320', campus: '万柳', ago: '23 天前', art: 'monitor', tags: ['显示器', '办公'] },
  ];
  const SEARCH_ITEMS = [HOME_ITEMS[2]];

  let artSeq = 0;
  function cardHtml(item) {
    const id = 'sa' + (++artSeq);
    return `<article class="item-card">
      <div class="card-visual">
        <button class="image-button" type="button" aria-label="查看 ${item.title}">${artSvg(item.art, id)}</button>
        <span class="condition-chip">${item.cond}</span>
        <button class="favorite-button" type="button" aria-label="收藏 ${item.title}"><i data-ic="heart" data-sz="17"></i></button>
      </div>
      <div class="card-body">
        <button class="card-title" type="button">${item.title}</button>
        <div class="card-tags">${item.tags.map((t) => `<span>${t}</span>`).join('')}<span>演示商品</span></div>
        <div class="price-row">
          <span class="price"><small>¥</small>${item.price}</span>
          <button class="compare-add" type="button" aria-label="对比 ${item.title}"><i data-ic="plus" data-sz="14"></i>对比</button>
        </div>
        <div class="card-foot"><span><i data-ic="map-pin" data-sz="12"></i>${item.campus}</span><span>${item.ago}</span></div>
      </div>
    </article>`;
  }

  function fillGrid(el, items) {
    el.innerHTML = items.map(cardHtml).join('');
    hydrateIcons(el);
  }

  const MATCH_NOTICE = {
    item: HOME_ITEMS[2],
    status: '可能合适，部分条件待确认',
    reason: '售价 ¥280，在 ¥300 预算内 · 万柳学区 · 95新 · 模型判断：部分条件尚待确认 · 偏好仅供参考，不作为硬性门槛',
    evidence: [
      ['鼠标', '静音鼠标'],
      ['无线', '无线'],
      ['静音', '静音'],
    ],
    questions: ['请确认商品是否具有“游戏鼠标”这一不接受的特征？'],
  };

  function noticeHtml(n) {
    const id = 'sa' + (++artSeq);
    return `<article class="notice unread">
      ${artSvg(n.item.art, id)}
      <div>
        <span class="task-status">${n.status}</span>
        <h3>${n.item.title}</h3>
        <p>${n.reason}</p>
        <details class="agent-evidence">
          <summary>查看助手核对依据</summary>
          ${n.evidence.map(([criterion, quote]) => `<p>${criterion}：<q>${quote}</q></p>`).join('')}
        </details>
        <div class="agent-questions">
          <strong>建议向卖家确认</strong>
          <ul>${n.questions.map((question) => `<li>${question}</li>`).join('')}</ul>
          <span class="hint">这些问题会加入咨询草稿。</span>
        </div>
        <div>
          <button class="text-button" type="button">查看商品<i data-ic="arrow-right" data-sz="14"></i></button>
          <button class="text-button" type="button">已买到这件</button>
          <button class="text-button" type="button">标为已读</button>
        </div>
      </div>
    </article>`;
  }

  const RAW_TEXT = '出一台九成新的 iPhone 15 128G，4500 元，燕园校区自提';
  const FILL = [
    ['title', 'iPhone 15 128G'],
    ['desc', '九成新，功能正常，燕园校区自提。'],
    ['category', '数码与影音'],
    ['price', '4500'],
    ['campus', '燕园校本部'],
    ['condition', '9成新'],
    ['tags', '手机，苹果'],
  ];
  const BATCH_TEXT = '九成新 MacBook Air M2 16G 512G，6500元\n全新未拆封 罗技鼠标，99元\n八成新 台灯，25元';
  const DRAFTS = [
    { title: 'MacBook Air M2 16G 512G', raw: '九成新 MacBook Air M2 16G 512G，6500元', price: '6500', campus: '万柳学区', cond: '9成新' },
    { title: '罗技无线鼠标', raw: '全新未拆封 罗技鼠标，99元', price: '99', campus: '万柳学区', cond: '全新' },
    { title: '台灯', raw: '八成新 台灯，25元', price: '25', campus: '万柳学区', cond: '8成新' },
  ];
  const SEARCH_QUERY = '300元以内的无线鼠标';
  const INTENT_QUERY = '300元以内的无线鼠标，不要游戏鼠标，最好静音';
  const INTENT_FILL = [
    ['category', '数码与影音'],
    ['price', '300'],
    ['campus', '万柳学区'],
    ['keywords', '鼠标，无线'],
    ['excluded', '游戏鼠标'],
    ['prefs', '静音'],
  ];


  const SCENES = {
    publish: {
      tag: '卖家侧 · 智能发布',
      tpl: 'sim-tpl-publish',
      dw: 640,
      dh: 0,
      dynamic: true,
      run: runPublish,
    },
    batch: {
      tag: '卖家侧 · 批量发布',
      tpl: 'sim-tpl-batch',
      dw: 640,
      dh: 0,
      dynamic: true,
      run: runBatch,
    },
    search: {
      tag: '买家侧 · 智能搜索',
      tpl: 'sim-tpl-search',
      dw: 980,
      dh: 760,
      run: runSearch,
    },
    intent: {
      tag: '买家侧 · 一键代蹲',
      tpl: 'sim-tpl-intent',
      dw: 980,
      dh: 760,
      run: runIntent,
    },
  };

  let cur = null;
  let generation = 0;

  function hydrateIcons(scope) {
    scope.querySelectorAll('i[data-ic]').forEach((el) => {
      const svg = document.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('width', el.getAttribute('data-sz') || '16');
      svg.setAttribute('height', el.getAttribute('data-sz') || '16');
      svg.setAttribute('fill', 'none');
      svg.setAttribute('stroke', 'currentColor');
      svg.setAttribute('stroke-width', '2');
      svg.setAttribute('stroke-linecap', 'round');
      svg.setAttribute('stroke-linejoin', 'round');
      svg.setAttribute('class', 'ic');
      svg.setAttribute('aria-hidden', 'true');
      svg.innerHTML = ICONS[el.getAttribute('data-ic')] || '';
      el.replaceWith(svg);
    });
  }


  function loadStyles(link) {
    return new Promise((resolve) => {
      if (link.sheet) { resolve(); return; }
      let done = false;
      const finish = () => { if (!done) { done = true; resolve(); } };
      link.addEventListener('load', finish);
      link.addEventListener('error', finish);
      setTimeout(finish, 1600);
    });
  }

  const isFast = () => reducedMotion.matches || Boolean(cur && cur.app.classList.contains('sim-fast'));

  function centerOf(el) {
    const lr = cur.layer.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    return {
      x: (r.left + r.width / 2 - lr.left) / cur.scale,
      y: (r.top + r.height / 2 - lr.top) / cur.scale,
    };
  }

  function layout() {
    if (!cur) return;
    const cfg = cur.cfg;
    const layer = cur.layer;
    if (window.innerWidth <= 860) {
      layer.classList.add('is-flow');
      stage.style.width = '';
      stage.style.height = '';
      layer.style.width = '';
      layer.style.height = '';
      layer.style.left = '';
      layer.style.top = '';
      layer.style.transform = '';
      cur.scale = 1;
      return;
    }
    layer.classList.remove('is-flow');
    const dw = cfg.dw;
    let dh = cfg.dh;
    if (cfg.dynamic) {
      layer.style.width = cfg.dw + 'px';
      layer.style.height = 'auto';
      layer.style.left = '0';
      layer.style.top = '0';
      layer.style.transform = 'none';
      const modal = cur.shadow.querySelector('.sim-modal');
      cur.modalH = modal ? Math.ceil(modal.getBoundingClientRect().height) : 620;
      dh = cur.modalH;
    }
    const sw = stage.clientWidth;
    const sh = stage.clientHeight;
    const s = Math.max(.28, Math.min((sw - 26) / dw, (sh - 18) / dh));
    cur.scale = s;
    layer.style.width = dw + 'px';
    layer.style.height = dh + 'px';
    layer.style.left = '50%';
    layer.style.top = '50%';
    layer.style.transform = `translate(-50%, -50%) scale(${s.toFixed(4)})`;
  }

  function relayout() {
    layout();
  }

  function placeCursor(x, y, instant) {
    const c = cur && cur.cursor;
    if (!c) return;
    const tf = `translate(${(x - 5).toFixed(1)}px, ${(y - 3).toFixed(1)}px)`;
    if (instant) {
      c.style.transition = 'none';
      c.style.transform = tf;
      void c.offsetWidth;
      c.style.transition = '';
    } else {
      c.style.transform = tf;
    }
  }

  function spawnCursor() {
    const dh = cur.cfg.dynamic ? cur.modalH : cur.cfg.dh;
    placeCursor(cur.cfg.dw * 0.74, dh * 0.9, true);
    if (isFast()) cur.cursor.style.display = 'none';
  }

  const SPEED = 0.32;

  function hold(ms) {
    if (isFast() || ms <= 0) return Promise.resolve();
    return new Promise((resolve) => { setTimeout(resolve, ms * SPEED); });
  }

  function ripple(px, py) {
    if (isFast()) return;
    const r = document.createElement('span');
    r.className = 'sim-ripple';
    r.style.left = px.toFixed(1) + 'px';
    r.style.top = py.toFixed(1) + 'px';
    cur.app.append(r);
    setTimeout(() => r.remove(), 700);
  }

  async function moveTo(el, alive) {
    if (!alive() || isFast() || !el) return;
    const p = centerOf(el);
    cur.cursor.style.transitionDuration = (0.62 * SPEED).toFixed(3) + 's';
    placeCursor(p.x, p.y, false);
    await hold(640);
  }

  async function click(el, alive) {
    if (!alive() || !el || isFast()) return;
    await moveTo(el, alive);
    if (!alive()) return;
    const ae = cur.shadow.activeElement;
    if (ae && ae !== el && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) ae.blur();
    const p = centerOf(el);
    cur.cursor.classList.add('is-down');
    el.classList.add('sim-pressed');
    ripple(p.x, p.y);
    await hold(120);
    if (!alive()) return;
    cur.cursor.classList.remove('is-down');
    await hold(150);
    if (!alive()) return;
    el.classList.remove('sim-pressed');
  }

  async function typeInto(el, text, alive, cps = 30) {
    if (!alive() || !el) return;
    el.classList.add('sim-lit');
    el.focus({ preventScroll: true });
    await hold(240);
    if (!alive()) return;
    if (isFast()) {
      el.value = text;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.blur();
      return;
    }
    for (const ch of text) {
      if (!alive()) return;
      el.value += ch;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      if (el.tagName === 'TEXTAREA') el.scrollTop = el.scrollHeight;
      await hold(1000 / cps + (ch === '，' || ch === '。' || ch === ' ' ? 130 : 0));
    }
    await hold(240);
    if (!alive()) return;
    el.classList.remove('sim-lit');
  }

  async function fillField(el, value, alive, cps = 40) {
    if (!alive() || !el) return;
    el.classList.remove('sim-lit');
    void el.offsetWidth;
    el.classList.add('sim-lit');
    await hold(180);
    if (!alive()) return;
    if (el.tagName === 'SELECT') {
      el.value = value;
      el.dispatchEvent(new Event('change', { bubbles: true }));
    } else if (isFast()) {
      el.value = value;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    } else {
      el.value = '';
      for (const ch of value) {
        if (!alive()) return;
        el.value += ch;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        await hold(1000 / cps);
      }
    }
    await hold(320);
    if (!alive()) return;
    el.classList.remove('sim-lit');
  }

  async function runPublish(alive) {
    const q = (sel) => cur.shadow.querySelector(sel);
    const raw = q('[data-f="raw"]');
    const parse = q('[data-f="parse"]');
    const parseLabel = q('[data-f="parseLabel"]');
    const submit = q('[data-f="submit"]');
    const submitLabel = q('[data-f="submitLabel"]');
    const toast = q('[data-f="toast"]');
    spawnCursor();
    await hold(420);
    if (!alive()) return;

    await click(raw, alive);
    if (!alive()) return;
    await typeInto(raw, RAW_TEXT, alive, 28);
    if (!alive()) return;

    await click(parse, alive);
    if (!alive()) return;
    parse.disabled = true;
    parseLabel.textContent = '识别中…';
    await hold(950);
    if (!alive()) return;
    parse.disabled = false;
    parseLabel.textContent = '智能识别并填充';

    for (const [key, value] of FILL) {
      if (!alive()) return;
      await fillField(q(`[data-f="${key}"]`), value, alive);
    }
    if (!alive()) return;

    await click(submit, alive);
    if (!alive()) return;
    submit.disabled = true;
    submitLabel.textContent = '正在处理…';
    await hold(650);
    if (!alive()) return;
    submit.disabled = false;
    submitLabel.textContent = '发布好物';
    toast.hidden = false;
    void toast.offsetWidth;
    toast.classList.add('is-in');
  }

  async function runBatch(alive) {
    const q = (sel) => cur.shadow.querySelector(sel);
    const tabBatch = q('[data-f="tabBatch"]');
    const tabDrafts = q('[data-f="tabDrafts"]');
    const importView = q('[data-f="importView"]');
    const lines = q('[data-f="lines"]');
    const lineHint = q('[data-f="lineHint"]');
    const importBtn = q('[data-f="importBtn"]');
    const importLabel = q('[data-f="importLabel"]');
    const draftView = q('[data-f="draftView"]');
    const publishBar = q('[data-f="publishBar"]');
    const selectCount = q('[data-f="selectCount"]');
    const reviewBtn = q('[data-f="reviewBtn"]');
    const confirm = q('[data-f="confirm"]');
    const confirmTitle = q('[data-f="confirmTitle"]');
    const confirmList = q('[data-f="confirmList"]');
    const publishBtn = q('[data-f="publishBtn"]');
    const publishLabel = q('[data-f="publishLabel"]');
    const draftCards = q('[data-f="draftCards"]');
    const draftEmpty = q('[data-f="draftEmpty"]');
    const notice = q('[data-f="notice"]');

    draftCards.innerHTML = DRAFTS.map((d) => `<article class="draft-card">
      <div class="draft-card-main">
        <label class="batch-draft-check"><input type="checkbox" aria-label="选择发布 ${d.title}">加入批量发布</label>
        <span class="draft-status">待发布</span>
        <h3>${d.title}</h3>
        <p>${d.raw}</p>
        <small>¥${d.price} · 暂未添加照片（可选）</small>
      </div>
      <div class="draft-card-actions">
        <button type="button" class="button secondary">完善并发布</button>
        <button type="button" class="icon-button" aria-label="删除 ${d.title}"><i data-ic="trash-2" data-sz="17"></i></button>
      </div>
    </article>`).join('');
    hydrateIcons(draftCards);
    confirmList.innerHTML = DRAFTS.map((d) => `<li>${d.title} · ¥${d.price} · ${d.campus} · ${d.cond} · 暂无照片</li>`).join('');
    const boxes = [...draftCards.querySelectorAll('input[type="checkbox"]')];

    lines.addEventListener('input', () => {
      const n = lines.value.split(/\r\n|\r|\n/).map((l) => l.trim()).filter(Boolean).length;
      lineHint.textContent = `已填写 ${n} 件。导入后请逐件检查识别结果，可以添加照片，再选择发布。最多保存 50 件待发布商品。`;
      importBtn.disabled = !n;
    });

    spawnCursor();
    await hold(420);
    if (!alive()) return;

    await click(lines, alive);
    if (!alive()) return;
    await typeInto(lines, BATCH_TEXT, alive, 40);
    if (!alive()) return;

    await click(importBtn, alive);
    if (!alive()) return;
    importBtn.disabled = true;
    importLabel.textContent = '正在逐件识别…';
    await hold(1100);
    if (!alive()) return;
    tabBatch.classList.remove('active');
    tabBatch.setAttribute('aria-selected', 'false');
    tabDrafts.classList.add('active');
    tabDrafts.setAttribute('aria-selected', 'true');
    tabDrafts.textContent = '待发布 3';
    importView.hidden = true;
    draftView.hidden = false;
    publishBar.hidden = false;
    notice.hidden = false;
    notice.textContent = '已导入 3 件待发布商品。请逐件核对，可按需补充照片。';
    relayout();
    await hold(520);
    if (!alive()) return;

    for (let i = 0; i < boxes.length; i++) {
      if (!alive()) return;
      await click(boxes[i], alive);
      if (!alive()) return;
      boxes[i].checked = true;
      selectCount.textContent = `已选 ${i + 1}/10 件 · 信息完整后可勾选`;
      reviewBtn.disabled = false;
      await hold(240);
      if (!alive()) return;
    }

    await click(reviewBtn, alive);
    if (!alive()) return;
    confirmTitle.textContent = '确认公开所选 3 件商品';
    publishLabel.textContent = '确认发布 3 件';
    confirm.hidden = false;
    relayout();
    await hold(680);
    if (!alive()) return;

    await click(publishBtn, alive);
    if (!alive()) return;
    publishBtn.disabled = true;
    publishLabel.textContent = '正在发布…';
    await hold(900);
    if (!alive()) return;
    publishBtn.disabled = false;
    draftCards.innerHTML = '';
    confirm.hidden = true;
    confirmList.innerHTML = '';
    publishBar.hidden = true;
    draftEmpty.hidden = false;
    tabDrafts.textContent = '待发布 0';
    notice.textContent = '已发布 3 件商品，可在“我的售卖”中查看。';
    relayout();
    await hold(500);
    if (!alive()) return;
  }

  async function runSearch(alive) {
    const q = (sel) => cur.shadow.querySelector(sel);
    const input = q('[data-f="q"]');
    const clearBtn = q('[data-f="clear"]');
    const submit = q('[data-f="submit"]');
    const smart = q('[data-f="smart"]');
    const headTitle = q('[data-f="headTitle"]');
    const headSub = q('[data-f="headSub"]');
    const headCount = q('[data-f="headCount"]');
    const defaultTools = q('[data-f="defaultTools"]');
    const defaultFilter = q('[data-f="defaultFilter"]');
    const defaultGrid = q('[data-f="defaultGrid"]');
    const smartBox = q('[data-f="smartBox"]');
    const tagText = q('[data-f="tagText"]');
    const thinking = q('[data-f="thinking"]');
    const pills = q('[data-f="pills"]');
    const resultCount = q('[data-f="resultCount"]');
    const resultGrid = q('[data-f="resultGrid"]');

    fillGrid(defaultGrid, HOME_ITEMS);
    input.addEventListener('input', () => { clearBtn.hidden = !input.value; });

    spawnCursor();
    await hold(420);
    if (!alive()) return;

    await click(smart, alive);
    if (!alive()) return;
    smart.classList.add('active');
    smart.setAttribute('aria-pressed', 'true');
    input.placeholder = '说人话就能搜：如“2000左右能记笔记的平板”';
    await hold(480);
    if (!alive()) return;

    await click(input, alive);
    if (!alive()) return;
    await typeInto(input, SEARCH_QUERY, alive, 26);
    if (!alive()) return;

    await click(submit, alive);
    if (!alive()) return;
    headTitle.textContent = '智能搜索';
    headSub.textContent = '说人话，也能搜得懂。';
    headCount.textContent = '… 件结果';
    defaultTools.hidden = true;
    defaultFilter.hidden = true;
    defaultGrid.hidden = true;
    smartBox.hidden = false;
    tagText.textContent = SEARCH_QUERY;
    thinking.hidden = false;
    pills.hidden = true;
    resultCount.textContent = '… 件好物';
    resultGrid.hidden = true;
    await hold(1200);
    if (!alive()) return;
    thinking.hidden = true;
    pills.hidden = false;
    headCount.textContent = '1 件结果';
    resultCount.textContent = '1 件好物';
    fillGrid(resultGrid, SEARCH_ITEMS);
    resultGrid.hidden = false;
    await hold(700);
    if (!alive()) return;
    await hold(800);
    if (!alive()) return;
  }

  async function runIntent(alive) {
    const q = (sel) => cur.shadow.querySelector(sel);
    const homeGrid = q('[data-f="homeGrid"]');
    const intentInput = q('[data-f="intentInput"]');
    const intentGo = q('[data-f="intentGo"]');
    const homeView = q('[data-f="homeView"]');
    const intentsView = q('[data-f="intentsView"]');
    const sheet = q('[data-f="sheet"]');
    const query = q('[data-f="query"]');
    const parsed = q('[data-f="parsed"]');
    const submit = q('[data-f="submit"]');
    const submitLabel = q('[data-f="submitLabel"]');
    const toast = q('[data-f="toast"]');
    const matchHint = q('[data-f="matchHint"]');
    const countText = q('[data-f="countText"]');
    const bell = q('[data-f="bell"]');
    const matchBtn = q('[data-f="matchBtn"]');
    const matchSheet = q('[data-f="matchSheet"]');
    const matchClose = q('[data-f="matchClose"]');
    const matchList = q('[data-f="matchList"]');

    fillGrid(homeGrid, HOME_ITEMS);
    matchList.innerHTML = noticeHtml(MATCH_NOTICE);
    hydrateIcons(matchList);
    matchBtn.addEventListener('click', () => { matchSheet.hidden = false; });
    matchClose.addEventListener('click', () => { matchSheet.hidden = true; });
    spawnCursor();
    await hold(420);
    if (!alive()) return;

    await click(intentInput, alive);
    if (!alive()) return;
    await typeInto(intentInput, INTENT_QUERY, alive, 24);
    if (!alive()) return;
    await click(intentGo, alive);
    if (!alive()) return;
    query.value = INTENT_QUERY;
    sheet.hidden = false;
    await hold(520);
    if (!alive()) return;

    await click(submit, alive);
    if (!alive()) return;
    submit.disabled = true;
    submitLabel.textContent = '正在处理…';
    await hold(1000);
    if (!alive()) return;
    submit.disabled = false;
    submitLabel.textContent = '确认条件，开始代蹲';
    parsed.hidden = false;
    await hold(320);
    if (!alive()) return;
    for (const [key, value] of INTENT_FILL) {
      if (!alive()) return;
      await fillField(q(`[data-f="${key}"]`), value, alive, 42);
    }
    if (!alive()) return;

    await click(submit, alive);
    if (!alive()) return;
    submit.disabled = true;
    submitLabel.textContent = '正在处理…';
    await hold(820);
    if (!alive()) return;
    sheet.hidden = true;
    homeView.hidden = true;
    intentsView.hidden = false;
    toast.hidden = false;
    void toast.offsetWidth;
    toast.classList.add('is-in');
    matchHint.hidden = false;
    countText.textContent = '累计发现 0 件好物';
    await hold(900);
    if (!alive()) return;

    await hold(1300);
    if (!alive()) return;
    matchHint.hidden = true;
    countText.textContent = '累计发现 1 件好物';
    bell.hidden = false;
    void bell.offsetWidth;
    bell.classList.add('is-in');
    await hold(900);
    if (!alive()) return;

    await click(matchBtn, alive);
    if (!alive()) return;
    matchSheet.hidden = false;
    await hold(700);
    if (!alive()) return;
  }

  function closeScene(skipFocus) {
    if (sim.hidden) return;
    const trigger = cur && cur.trigger;
    generation++;
    if (cur) {
      cur.alive = () => false;
      cur.layer.remove();
    }
    cur = null;
    sim.hidden = true;
    root.classList.remove('sim-open');
    if (page) page.inert = false;
    if (!skipFocus && trigger && document.contains(trigger)) trigger.focus({ preventScroll: true });
  }

  function openScene(key, trigger) {
    const cfg = SCENES[key];
    if (!cfg) return;
    const tpl = document.getElementById(cfg.tpl);
    if (!tpl) return;
    closeScene(true);

    const g = ++generation;
    cur = { key, cfg, trigger, scale: 1, modalH: cfg.dh, alive: () => generation === g };

    tagEl.textContent = cfg.tag;


    const layer = document.createElement('div');
    layer.className = 'sim-layer';
    stage.append(layer);
    const shadow = layer.attachShadow({ mode: 'open' });
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'sim-app.css';
    shadow.append(link);

    const app = document.createElement('div');
    app.className = 'sim-app';
    app.setAttribute('aria-hidden', 'true');
    app.append(tpl.content.cloneNode(true));
    hydrateIcons(app);
    shadow.append(app);

    const cursor = document.createElement('div');
    cursor.className = 'sim-cursor';
    cursor.setAttribute('aria-hidden', 'true');
    cursor.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M4 2.6 4 20.4 8.9 16 12.1 22.8 15 21.5 11.9 14.8 18.6 14.8Z" fill="#152620" stroke="#fbfcf8" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    app.append(cursor);

    cur.layer = layer;
    cur.shadow = shadow;
    cur.app = app;
    cur.cursor = cursor;
    if (reducedMotion.matches) app.classList.add('sim-fast');

    sim.hidden = false;
    root.classList.add('sim-open');
    if (page) page.inert = true;

    loadStyles(link).then(() => {
      if (!cur || generation !== g) return;
      layout();
      Promise.resolve(cfg.run(cur.alive)).catch(() => {});
    });

    backBtn.focus({ preventScroll: true });
  }

  document.querySelectorAll('.fb-item[data-sim]').forEach((card) => {
    card.addEventListener('click', (e) => {
      e.stopPropagation();
      openScene(card.dataset.sim, card);
    });
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        e.stopPropagation();
        openScene(card.dataset.sim, card);
      }
    });
  });
  backBtn.addEventListener('click', () => closeScene());
  replayBtn.addEventListener('click', () => {
    if (cur) openScene(cur.key, cur.trigger);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !sim.hidden) {
      e.preventDefault();
      closeScene();
    }
  });
  window.addEventListener('resize', () => { if (cur) layout(); });
})();
