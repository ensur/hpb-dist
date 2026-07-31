/* Роутер экранов: показывает их по очереди, экраны зовут api.next() */
(function () {
  const ORDER = ['lock', 'newspaper', 'google', 'booking', 'captcha', 'wordle', 'fireworks'];
  const screens = window.HPB_SCREENS || {};
  const app = document.getElementById('app');
  let idx = -1;

  const qs = new URLSearchParams(location.search);

  // ?screen=wordle — после замка прыгаем сразу на нужный экран (для отладки)
  const jumpParam = qs.get('screen');
  const jumpTo = jumpParam && ORDER.includes(jumpParam) && jumpParam !== 'lock' ? jumpParam : null;

  // ?debug=1 — лог размеров вьюпорта (для headless-проверок)
  if (qs.has('debug')) {
    window.addEventListener('load', () =>
      console.log('[debug] innerWidth=' + innerWidth + ' scrollWidth=' + document.documentElement.scrollWidth));
  }

  function next() {
    idx++;
    if (idx === 1 && jumpTo) idx = ORDER.indexOf(jumpTo);
    if (idx >= ORDER.length) return;
    const name = ORDER[idx];
    const init = screens[name];

    const section = document.createElement('section');
    section.className = 'screen screen--' + name;
    app.replaceChildren(section);
    window.scrollTo(0, 0);

    if (!init) {
      section.innerHTML = '<p style="padding:2rem">Экран «' + name + '» не найден.</p>';
      return;
    }
    init(section, { next, config: window.HPB_CONFIG, util: window.HPB_UTIL });
    requestAnimationFrame(() => section.classList.add('screen--visible'));
  }

  // подстраховка: тап по конфетти-канвасу не должен блокировать клики
  document.getElementById('confetti-layer').style.pointerEvents = 'none';

  next();
})();
