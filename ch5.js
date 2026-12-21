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
