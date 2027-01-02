/* Уведомление о cookie и тень верхней панели при прокрутке.
   Полоса показывается, пока в localStorage нет отметки cookie_consent=1. */
(function () {
  'use strict';
  var bar = document.getElementById('cookie-bar');
  if (bar) {
    var accepted = false;
    try { accepted = localStorage.getItem('cookie_consent') === '1'; } catch (e) { accepted = false; }
    if (!accepted) {
      bar.hidden = false;
      document.body.classList.add('cookie-open');
      var setCookieBarHeight = function () {
        document.documentElement.style.setProperty('--cookie-bar-h', bar.offsetHeight + 'px');
      };
      setCookieBarHeight();
      window.addEventListener('resize', setCookieBarHeight, { passive: true });
      var btn = document.getElementById('cookie-accept');
      if (btn) {
        btn.addEventListener('click', function () {
          try { localStorage.setItem('cookie_consent', '1'); } catch (e) {}
          bar.hidden = true;
          document.body.classList.remove('cookie-open');
          document.documentElement.style.setProperty('--cookie-bar-h', '0px');
        });
      }
    }
  }

  /* Плавающая кнопка «Связаться»: раскрывает Telegram и MAX. */
  var fab = document.getElementById('contact-fab');
  if (fab) {
    var toggle = fab.querySelector('.contact-fab-toggle');
    var panel = document.getElementById('contact-fab-panel');
    if (toggle && panel) {
      var closeFab = function () {
        panel.hidden = true;
        toggle.setAttribute('aria-expanded', 'false');
      };
      toggle.addEventListener('click', function (e) {
        e.stopPropagation();
        var willOpen = panel.hidden;
        panel.hidden = !willOpen;
        toggle.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      });
      document.addEventListener('click', function (e) {
        if (!panel.hidden && !fab.contains(e.target)) closeFab();
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !panel.hidden) { closeFab(); toggle.focus(); }
      });
      panel.addEventListener('click', function (e) {
        if (e.target && e.target.closest && e.target.closest('a')) closeFab();
      });
    }
  }

  var top = document.querySelector('.topbar');
  if (top) {
    var onScroll = function () { top.classList.toggle('is-scrolled', window.scrollY > 4); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
})();

  // copy terminal commands
  document.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('button.cmd-copy') : null;
    if (!btn) return;
    var text = btn.getAttribute('data-copy') || '';
    var old = btn.textContent;
    function done() {
      btn.textContent = 'Скопировано';
      btn.classList.add('done');
      setTimeout(function () { btn.textContent = old; btn.classList.remove('done'); }, 1400);
    }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (err) {}
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallback(); done(); });
    } else { fallback(); done(); }
  });

  // hide contact FAB when contact/FAQ/footer is visible (no overlap with lists/legal text)
  (function () {
    var fab = document.getElementById('contact-fab');
    if (!fab) return;
    var zones = [document.getElementById('contact'), document.getElementById('faq'), document.querySelector('.sitefoot')].filter(Boolean);
    if (!zones.length || !('IntersectionObserver' in window)) return;
    var state = new Map();
    var closePanel = function () {
      var p = document.getElementById('contact-fab-panel');
      var t = fab.querySelector('.contact-fab-toggle');
      if (p && !p.hidden) { p.hidden = true; if (t) t.setAttribute('aria-expanded', 'false'); }
    };
    var apply = function () {
      var hide = zones.some(function (z) { return state.get(z); });
      fab.classList.toggle('is-hidden', hide);
      if (hide) closePanel();
    };
    var fabHideObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { state.set(entry.target, entry.isIntersecting); });
      apply();
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.05 });
    zones.forEach(function (z) { fabHideObserver.observe(z); });
  })();

/* ── премиальный слой: подсветка карточек за курсором, счётчики, ──
   ── запасная полоса прогресса, если нет CSS scroll-timeline        ── */
(function () {
  'use strict';
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  /* полоса прогресса — только если браузер не умеет animation-timeline */
  var supportsTimeline = !!(window.CSS && CSS.supports && CSS.supports('animation-timeline', 'scroll()'));
  if (!supportsTimeline) {
    var bar = document.createElement('div');
    bar.className = 'scroll-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    var queued = false;
    var tick = function () {
      queued = false;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var k = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.transform = 'scaleX(' + k.toFixed(4) + ')';
    };
    window.addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(tick); } }, { passive: true });
    window.addEventListener('resize', tick, { passive: true });
    tick();
  }

  /* подсветка за курсором */
  if (window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var glow = document.querySelectorAll('.card, .principle, .library-strip');
    Array.prototype.forEach.call(glow, function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        el.style.setProperty('--mx', (((e.clientX - r.left) / r.width) * 100).toFixed(1) + '%');
        el.style.setProperty('--my', (((e.clientY - r.top) / r.height) * 100).toFixed(1) + '%');
      }, { passive: true });
    });
  }

  /* счётчики в плашках карточек: 0 → число при появлении */
  if ('IntersectionObserver' in window) {
    var nums = [];
    Array.prototype.forEach.call(document.querySelectorAll('.card-plate .figure'), function (el) {
      var t = (el.textContent || '').trim();
      if (/^\d{1,4}$/.test(t)) nums.push({ el: el, to: parseInt(t, 10) });
    });
    if (nums.length) {
      nums.forEach(function (n) {
        n.el.style.minWidth = Math.ceil(n.el.getBoundingClientRect().width) + 'px';
        n.el.textContent = '0';
      });
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          io.unobserve(e.target);
          var item = null;
          for (var i = 0; i < nums.length; i++) { if (nums[i].el === e.target) { item = nums[i]; break; } }
          if (!item || item.done) return;
          item.done = true;
          var t0 = 0, dur = 900;
          var step = function (ts) {
            if (!t0) t0 = ts;
            var k = Math.min(1, (ts - t0) / dur);
            var eased = 1 - Math.pow(1 - k, 3);
            item.el.textContent = String(Math.round(item.to * eased));
            if (k < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        });
      }, { threshold: 0.35 });
      nums.forEach(function (n) { io.observe(n.el); });
    }
  }

/* v21: всплеск на нажатие акцентных кнопок (по точке курсора/пальца) */
(function () {
  var SEL = '.btn, .hero-jump:not(.hero-jump--ghost), .cta-main, .contact-fab-toggle';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  document.addEventListener('pointerdown', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest(SEL) : null;
    if (!btn) return;
    var r = btn.getBoundingClientRect();
    var d = Math.max(r.width, r.height) * 2;
    var s = document.createElement('span');
    s.className = 'ripple';
    s.setAttribute('aria-hidden', 'true');
    s.style.width = s.style.height = d + 'px';
    s.style.left = (e.clientX - r.left - d / 2) + 'px';
    s.style.top = (e.clientY - r.top - d / 2) + 'px';
    btn.appendChild(s);
    s.addEventListener('animationend', function () { if (s.parentNode) s.parentNode.removeChild(s); });
  }, { passive: true });
})();
})();


  // hero-cue: скрывается после начала прокрутки
  (function () {
    var cue = document.querySelector('.hero-cue');
    if (!cue) return;
    var onScroll = function () { cue.classList.toggle('is-hidden', window.scrollY > 80); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  })();

  // лёгкий параллакс портрета за курсором (только desktop + без reduce)
  (function () {
    if (!window.matchMedia) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var hero = document.querySelector('.hero');
    var inner = hero && hero.querySelector('.portrait-inner');
    if (!hero || !inner) return;
    var tx = 0, ty = 0, raf = null;
    var apply = function () {
      inner.style.setProperty('--portrait-x', tx.toFixed(1) + 'px');
      inner.style.setProperty('--portrait-y', ty.toFixed(1) + 'px');
      raf = null;
    };
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      var ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
      tx = Math.max(-1, Math.min(1, nx)) * 6;
      ty = Math.max(-1, Math.min(1, ny)) * 4;
      if (!raf) raf = requestAnimationFrame(apply);
    }, { passive: true });
    hero.addEventListener('pointerleave', function () {
      tx = 0; ty = 0;
      if (!raf) raf = requestAnimationFrame(apply);
    });
  })();

  // параллакс фото рабочего места при прокрутке
  (function () {
    if (!window.matchMedia || !window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
    var ws = document.querySelector('.workspace');
    if (!ws) return;
    var ticking = false;
    var update = function () {
      ticking = false;
      var r = ws.getBoundingClientRect();
      if (r.bottom < -100 || r.top > window.innerHeight + 100) return;
      var d = (r.top + r.height / 2 - window.innerHeight / 2) / (window.innerHeight / 2 + r.height / 2);
      d = Math.max(-1, Math.min(1, d));
      var max = Math.min(8, r.height * 0.03);
      ws.style.setProperty('--ws-y', (d * max).toFixed(1) + 'px');
    };
    var onScroll = function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();
  })();
