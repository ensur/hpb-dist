/* Экран 4. reCAPTCHA: чекбокс «Я не робот» → окно с фотографиями */
window.HPB_SCREENS = window.HPB_SCREENS || {};
window.HPB_SCREENS.captcha = function (root, api) {
  const { tpl, el, vibrate, confettiBurst, sleep } = api.util;
  const cfg = api.config.captcha;
  const selected = new Set();

  /* ── Шаг 1: виджет с чекбоксом ── */
  const checkbox = el('button', { class: 'rc__checkbox', 'aria-label': 'checkbox' });
  const widget = el('div', { class: 'rc-widget' }, [
    checkbox,
    el('span', { class: 'rc-widget__label' }, tpl(cfg.widgetLabel)),
    el('div', { class: 'rc-widget__brand' }, [
      el('div', {
        class: 'rc-widget__icon',
        html: '<svg viewBox="0 0 32 32" width="28" height="28"><path d="M16 4a12 12 0 1 0 12 12h-4.5a7.5 7.5 0 1 1-7.5-7.5V13l8-6.5L16 0v4z" fill="#4a90e2"/></svg>',
      }),
      el('small', {}, 'reCAPTCHA'),
      el('small', { class: 'rc-widget__terms' }, 'Конфиденциальность · Условия'),
    ]),
  ]);

  checkbox.addEventListener('click', async () => {
    checkbox.classList.add('rc__checkbox--spin');
    vibrate(15);
    await sleep(1500);
    widget.classList.add('rc-widget--gone');
    card.classList.remove('cp--hidden');
  }, { once: true });

  /* ── Шаг 2: окно с сеткой фото ── */
  const grid = el('div', { class: 'cp__grid' },
    cfg.photos.map((src, i) => {
      const cell = el('button', { class: 'cp__cell', 'aria-pressed': 'false' }, [
        el('img', { src, alt: 'фото ' + (i + 1) }),
        el('span', { class: 'cp__check' }, '✓'),
      ]);
      cell.addEventListener('click', () => {
        if (selected.has(i)) { selected.delete(i); cell.classList.remove('cp__cell--on'); }
        else { selected.add(i); cell.classList.add('cp__cell--on'); vibrate(15); }
        msg.textContent = '';
      });
      return cell;
    })
  );

  const msg = el('p', { class: 'cp__msg' });

  const jokeBtn = (icon, text) =>
    el('button', {
      class: 'cp__icon-btn',
      onclick: () => { msg.textContent = tpl(text); msg.className = 'cp__msg'; },
    }, icon);

  const verifyBtn = el('button', { class: 'btn btn--captcha' }, 'ПОДТВЕРДИТЬ');
  verifyBtn.addEventListener('click', async () => {
    if (selected.size === 0) {
      msg.textContent = tpl(cfg.errorNone);
      msg.className = 'cp__msg cp__msg--err';
      vibrate([60, 40, 60]);
      return;
    }
    const all = selected.size === cfg.photos.length;
    msg.textContent = tpl(all ? cfg.successAll : cfg.successSome);
    msg.className = 'cp__msg cp__msg--ok';
    verifyBtn.disabled = true;
    confettiBurst(140);
    vibrate([30, 50, 30, 50, 80]);
    await sleep(2600);
    api.next();
  });

  const card = el('div', { class: 'cp cp--hidden' }, [
    el('div', { class: 'cp__head' }, [
      el('p', { class: 'cp__lead' }, tpl(cfg.taskLead)),
      el('h2', { class: 'cp__strong' }, tpl(cfg.taskStrong)),
      el('small', {}, 'Если таких изображений нет, нажмите «Подтвердить». Их не может не быть.'),
    ]),
    grid,
    msg,
    el('div', { class: 'cp__footer' }, [
      el('div', { class: 'cp__icons' }, [
        jokeBtn('⟳', cfg.refreshJoke),
        jokeBtn('🎧', cfg.audioJoke),
        jokeBtn('ⓘ', cfg.infoJoke),
      ]),
      verifyBtn,
    ]),
  ]);

  root.append(el('div', { class: 'rc' }, [widget, card]));

  // ?step2 — сразу показать сетку (для отладки)
  if (new URLSearchParams(location.search).has('step2')) {
    widget.classList.add('rc-widget--gone');
    card.classList.remove('cp--hidden');
  }
};
