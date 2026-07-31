/* Экран 2. Пародия на поисковик: главная → страница выдачи */
window.HPB_SCREENS = window.HPB_SCREENS || {};
window.HPB_SCREENS.google = function (root, api) {
  const { tpl, el, typewriter, sleep } = api.util;
  const cfg = api.config.google;

  const LOGO_COLORS = ['#4285F4', '#EA4335', '#FBBC05', '#4285F4', '#34A853', '#EA4335'];
  const logoEl = (cls) => el('div', { class: cls },
    'Google'.split('').map((ch, i) => el('span', { style: 'color:' + LOGO_COLORS[i % 6] }, ch)));

  const wrap = el('div', { class: 'g' });
  root.append(wrap);

  /* ── Фаза 1: главная страница ── */
  const qText = el('span', { class: 'g__query-text' });
  const caret = el('span', { class: 'g__caret' });
  const home = el('div', { class: 'g-home' }, [
    logoEl('g-home__logo'),
    el('div', { class: 'g__searchbox' }, [
      el('span', { class: 'g__lens' }, '🔍'),
      qText, caret,
      el('span', { class: 'g__mic' }, '🎤'),
    ]),
    el('div', { class: 'g-home__btns' }, [
      el('button', { class: 'g-home__btn', onclick: showSerp }, tpl(cfg.btnSearch)),
      el('button', { class: 'g-home__btn', onclick: showSerp }, tpl(cfg.btnLucky)),
    ]),
  ]);
  wrap.append(home);

  let serpShown = false;
  const qs = new URLSearchParams(location.search);
  if (qs.has('serp')) {
    // отладка: сразу страница выдачи
    qText.textContent = tpl(cfg.query);
    showSerp();
  } else if (!qs.has('noauto')) {
    (async () => {
      await sleep(800);
      await typewriter(qText, tpl(cfg.query), 85);
      await sleep(900);
      showSerp();
    })();
  }

  /* ── Фаза 2: страница выдачи ── */
  function showSerp() {
    if (serpShown || !qText.textContent) return;
    serpShown = true;

    const results = cfg.results.map((r) => {
      const item = el('div', { class: 'g__result' + (r.isLink ? ' g__result--link' : '') }, [
        el('div', { class: 'g__crumb' }, [
          el('span', { class: 'g__favicon' }, r.favicon || '🌐'),
          el('span', { class: 'g__url' }, tpl(r.url)),
        ]),
        el('a', { class: 'g__title' }, tpl(r.title)),
        // snippet: строка или массив строк — каждая с новой строки
        ...[].concat(r.snippet).map((s) => el('p', { class: 'g__snippet' }, tpl(s))),
      ]);
      if (r.isLink) {
        item.addEventListener('click', () => api.next());
      } else {
        item.addEventListener('click', () => {
          item.classList.remove('g__result--shake');
          void item.offsetWidth;
          item.classList.add('g__result--shake');
        });
      }
      return item;
    });

    const serp = el('div', { class: 'g-serp' }, [
      el('header', { class: 'g-serp__head' }, [
        logoEl('g-serp__logo'),
        el('div', { class: 'g-serp__box' }, [
          el('span', { class: 'g-serp__q' }, tpl(cfg.query)),
          el('span', { class: 'g-serp__lens' }, '🔍'),
        ]),
      ]),
      el('nav', { class: 'g-serp__tabs' },
        cfg.tabs.map((t, i) => el('span', { class: 'g-serp__tab' + (i === 0 ? ' g-serp__tab--on' : '') }, t))),
      el('div', { class: 'g-serp__body' }, [
        el('p', { class: 'g__dym' }, [
          tpl(cfg.didYouMeanLead) + ' ',
          el('a', { class: 'g__dym-link' }, tpl(cfg.didYouMean)),
        ]),
        el('p', { class: 'g__stats' }, tpl(cfg.stats)),
        ...results,
        el('div', { class: 'g__paa' }, [
          el('h3', { class: 'g__paa-title' }, 'Люди также спрашивают'),
          ...cfg.peopleAsk.map((x) =>
            el('details', { class: 'g__paa-item' }, [
              el('summary', {}, tpl(x.q)),
              el('p', {}, tpl(x.a)),
            ])),
        ]),
        el('div', { class: 'g__kp' }, [
          el('img', { class: 'g__kp-photo', src: cfg.kpPhoto || api.config.captcha.photos[0], alt: '' }),
          el('div', { class: 'g__kp-name' }, api.config.her.name),
          el('div', { class: 'g__kp-caption' }, tpl(cfg.knowledge.caption)),
          ...cfg.knowledge.facts.map(([k, v]) =>
            el('p', { class: 'g__kp-fact' }, [el('b', {}, k + ': '), tpl(v)])),
        ]),
        el('p', { class: 'g__hint' }, tpl(cfg.hint)),
      ]),
    ]);

    wrap.replaceChildren(serp);
    window.scrollTo(0, 0);
    setTimeout(() => {
      const target = serp.querySelector('.g__result--link');
      target && target.classList.add('g__result--pulse');
    }, 3500);
  }
};
