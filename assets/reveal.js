(function () {
  'use strict';
  // reveal-ready ставит reveal-init.js в <head> до первой отрисовки (без FOUC).
  // Здесь только наблюдатель; при любой ошибке класс снимается — контент виден.
  var root = document.documentElement;
  if (!('IntersectionObserver' in window)) { root.classList.remove('reveal-ready'); return; }
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { root.classList.remove('reveal-ready'); return; }

  var selector = [
    '.section-head', '.group-head', '.chips', '.tools-note', '.library-strip',
    '.card', '.principle', '.refusal', '.approach-note', '.workspace',
    '.faq-item', '.contact-tile', '.c-row', '.contact-factsline',
    '.case-head > *', '.case-text > *', '.case-side', '.policy .wrap > *'
  ].join(',');
  var items = Array.prototype.slice.call(document.querySelectorAll(selector));
  if (!items.length) { root.classList.remove('reveal-ready'); return; }

  // Каскад: задержка по порядку внутри своей группы (не более 6 шагов).
  items.forEach(function (el) {
    var parent = el.parentElement;
    if (!parent) return;
    var peers = Array.prototype.slice.call(parent.children);
    var idx = Math.min(peers.indexOf(el), 4);
    if (idx < 0) idx = 0;
    el.style.setProperty('--reveal-delay', (idx * 30) + 'ms');
    if (el.classList.contains('chips')) {
      Array.prototype.forEach.call(el.querySelectorAll('.chip'), function (chip, i) {
        chip.style.setProperty('--reveal-delay', (Math.min(i, 10) * 16) + 'ms');
      });
    }
  });

  try {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -2% 0px', threshold: 0.04 });
    items.forEach(function (c) { io.observe(c); });
    window.__revealReady = true;
  } catch (e) {
    root.classList.remove('reveal-ready');
  }
})();
