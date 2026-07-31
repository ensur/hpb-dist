/* Экран 1. Городская газета конца 90-х — номер за день её рождения */
window.HPB_SCREENS = window.HPB_SCREENS || {};
window.HPB_SCREENS.newspaper = function (root, api) {
  const { tpl, el } = api.util;
  const cfg = api.config.newspaper;
  const her = api.config.her;

  const birth = new Date(her.birthDate + 'T00:00:00');
  const dateStr = birth.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const dayOfYear = Math.round((birth - new Date(birth.getFullYear(), 0, 0)) / 864e5);
  const issn = birth.getFullYear() + '-' + String(birth.getMonth() + 1).padStart(2, '0') + String(birth.getDate()).padStart(2, '0');

  const paper = el('div', { class: 'paper' }, [
    el('header', { class: 'paper__head' }, [
      el('h1', { class: 'paper__name' }, tpl(cfg.paperName)),
      el('div', { class: 'paper__redline' }),
      el('div', { class: 'paper__meta' }, [
        el('span', {}, tpl(cfg.paperSub)),
        el('span', {}, '№ ' + dayOfYear),
        el('span', {}, dateStr),
        el('span', {}, tpl(cfg.price)),
      ]),
    ]),

    el('div', { class: 'paper__kicker' }, tpl(cfg.kicker)),
    el('h2', { class: 'paper__headline' }, tpl(cfg.headline)),
    el('p', { class: 'paper__lead' }, tpl(cfg.lead)),

    el('figure', { class: 'paper__photo' }, [
      el('img', { class: 'paper__photo-img', src: cfg.photo, alt: 'Роддом № 1' }),
    ]),

    el('div', { class: 'paper__columns' },
      cfg.article.map((p) => el('p', { class: 'paper__p' }, tpl(p)))
    ),

    el('aside', { class: 'paper__chronicle' }, [
      el('h3', { class: 'paper__chronicle-title' }, tpl(cfg.chronicleTitle)),
      el('ul', { class: 'paper__list' },
        cfg.chronicle.map((n) => el('li', {}, tpl(n)))
      ),
    ]),

    el('div', { class: 'paper__weather' }, tpl(cfg.weather)),

    el('section', { class: 'paper__ads' }, [
      el('h3', { class: 'paper__ads-title' }, tpl(cfg.classifiedsTitle)),
      ...cfg.classifieds.map((a) => el('p', { class: 'paper__ad' }, tpl(a))),
    ]),

    el('footer', { class: 'paper__foot' }, [
      el('div', { class: 'paper__barcode' }),
      el('span', { class: 'paper__issn' }, 'ISSN ' + issn),
    ]),

    el('button', { class: 'btn btn--paper', onclick: () => api.next() }, tpl(cfg.continueLabel)),
  ]);

  root.append(paper);
};
