/* Переключение темы. Режим выставлен скриптом в <head> до отрисовки — здесь только
   кнопка, память выбора и реакция на смену системной настройки, пока выбора нет. */
(function () {
  var root = document.documentElement;
  var btn = document.querySelector('.theme-toggle');
  var mq = window.matchMedia('(prefers-color-scheme: light)');

  function stored() {
    try {
      var t = localStorage.getItem('theme');
      return t === 'light' || t === 'dark' ? t : null;
    } catch (e) { return null; }
  }
  function current() {
    return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  }
  function apply(theme) {
    root.setAttribute('data-theme', theme);
    var metas = document.querySelectorAll('meta[name="theme-color"][data-theme]');
    for (var i = 0; i < metas.length; i++) {
      metas[i].setAttribute('media', metas[i].getAttribute('data-theme') === theme ? 'all' : 'not all');
    }
    if (!btn) return;
    var light = theme === 'light';
    btn.setAttribute('aria-pressed', light ? 'true' : 'false');
    btn.setAttribute('aria-label', light ? 'Светлая тема. Включить тёмную' : 'Тёмная тема. Включить светлую');
    btn.setAttribute('title', light ? 'Включить тёмную тему' : 'Включить светлую тему');
  }

  apply(current());

  if (btn) {
    btn.addEventListener('click', function () {
      var next = current() === 'light' ? 'dark' : 'light';
      root.classList.add('theme-switching');
      setTimeout(function () { root.classList.remove('theme-switching'); }, 520);
      apply(next);
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  }

  function onSystem(e) { if (!stored()) apply(e.matches ? 'light' : 'dark'); }
  if (mq.addEventListener) mq.addEventListener('change', onSystem);
  else if (mq.addListener) mq.addListener(onSystem);
})();
