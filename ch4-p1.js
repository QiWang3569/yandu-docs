(() => {
  'use strict';

  const root = document.documentElement;
  const page = document.getElementById('hl') || document.querySelector('.hl');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const embedded = window.parent !== window;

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

  const track = document.getElementById('sliderTrack');
  const view = document.getElementById('sliderView');
  const tabs = Array.from(document.querySelectorAll('.slider-tab'));
  const dots = Array.from(document.querySelectorAll('.slider-dot'));
  const slides = Array.from(document.querySelectorAll('.slide'));
  const prevBtn = document.querySelector('.slider-arrow--prev');
  const nextBtn = document.querySelector('.slider-arrow--next');
  let cur = 0;
  let suppressClick = false;

  function go(i) {
    if (!track || !slides.length) return;
    cur = ((i % slides.length) + slides.length) % slides.length;
    track.style.transform = 'translateX(-' + (cur * 100) + '%)';
    tabs.forEach((t, n) => {
      const on = n === cur;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });
    dots.forEach((d, n) => {
      const on = n === cur;
      d.classList.toggle('is-active', on);
      if (on) d.setAttribute('aria-current', 'true');
      else d.removeAttribute('aria-current');
    });
    slides.forEach((s, n) => { s.inert = n !== cur; });
  }

  tabs.forEach((t, n) => t.addEventListener('click', () => go(n)));
  dots.forEach((d, n) => d.addEventListener('click', () => go(n)));
  if (prevBtn) prevBtn.addEventListener('click', () => go(cur - 1));
  if (nextBtn) nextBtn.addEventListener('click', () => go(cur + 1));

  const tablist = document.querySelector('.slider-tabs');
  if (tablist) {
    tablist.addEventListener('keydown', (e) => {
      let next = null;
      if (e.key === 'ArrowRight') next = cur + 1;
      else if (e.key === 'ArrowLeft') next = cur - 1;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = slides.length - 1;
      if (next === null) return;
      e.preventDefault();
      go(next);
      if (tabs[cur]) tabs[cur].focus();
    });
  }

  if (view) {
    let downX = 0, downY = 0, downId = null;
    view.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('.slider-arrow')) return;
      downX = e.clientX;
      downY = e.clientY;
      downId = e.pointerId;
    });
    view.addEventListener('pointerup', (e) => {
      if (downId === null || e.pointerId !== downId) return;
      downId = null;
      const dx = e.clientX - downX;
      const dy = e.clientY - downY;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
        suppressClick = true;
        setTimeout(() => { suppressClick = false; }, 80);
        go(cur + (dx < 0 ? 1 : -1));
      }
    });
    view.addEventListener('pointercancel', () => { downId = null; });
  }
  go(0);

  const zoom = document.getElementById('zoom');
  const zoomImg = document.getElementById('zoomImg');
  if (zoom && zoomImg) {
    document.querySelectorAll('.slide-img, .mail-img').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        if (suppressClick) { e.preventDefault(); return; }
        const img = btn.querySelector('img');
        zoomImg.src = img.currentSrc || img.src;
        zoomImg.alt = img.alt;
        zoom.showModal();
        zoom.querySelector('.zoom-close').focus();
      });
    });
    zoom.addEventListener('click', (e) => {
      if (e.target === zoom || e.target.closest('.zoom-close')) zoom.close();
    });
    zoom.addEventListener('close', () => { zoomImg.removeAttribute('src'); });
  }
})();
