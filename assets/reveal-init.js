/* Готовит класс reveal-ready до отрисовки; наблюдатель — в reveal.js. */
(function () {
  try {
    if (!('IntersectionObserver' in window)) return;
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    document.documentElement.classList.add('reveal-ready');
    setTimeout(function () {
      if (!window.__revealReady) document.documentElement.classList.remove('reveal-ready');
    }, 1500);
  } catch (e) {}
})();
