/* Экран 3. Booking: «Дом целиком» — место, где она уже живёт.
   Оценки ставит она сама, владелец отвечает на каждую. */
window.HPB_SCREENS = window.HPB_SCREENS || {};
window.HPB_SCREENS.booking = function (root, api) {
  const { tpl, el, vibrate, confettiBurst } = api.util;
  const cfg = api.config.booking;
  const rateCfg = cfg.rate;

  const section = (title) => el('h2', { class: 'bk__section' }, tpl(title));

  /* — шапка с рейтингом, который выставит она — */
  const ratingScoreEl = el('span', { class: 'bk__rating-score bk__rating-score--empty' }, cfg.ratingPlaceholder);
  const ratingLabelEl = el('b', {}, '');
  const ratingSubEl = el('small', {}, tpl(cfg.ratingWaitLabel));

  /* — интерактивные оценки — */
  const values = new Array(rateCfg.categories.length).fill(0);
  const summaryWrap = el('div', { class: 'bk__rate-summary bk__rate-summary--hidden' });

  /* кнопка заблокирована, пока не выставлены все оценки */
  const ctaBtn = el('button', { class: 'btn btn--booking', disabled: 'disabled' }, tpl(cfg.ctaLockedLabel));
  ctaBtn.addEventListener('click', () => { if (!ctaBtn.disabled) api.next(); });

  function onRated() {
    if (values.some((v) => v === 0)) return;

    ctaBtn.disabled = false;
    ctaBtn.textContent = tpl(cfg.ctaLabel);
    ctaBtn.classList.add('btn--unlocked');
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    const score = (Math.round(avg * 10) / 10).toFixed(1);

    ratingScoreEl.textContent = score;
    ratingScoreEl.classList.remove('bk__rating-score--empty');
    ratingLabelEl.textContent =
      avg >= 9.5 ? rateCfg.labels.high : avg >= 8 ? rateCfg.labels.mid : rateCfg.labels.low;
    ratingSubEl.textContent = 'оценка единственного гостя';

    const perfect = values.every((v) => v === 10);
    summaryWrap.replaceChildren(...[
      el('div', { class: 'bk__rate-summary-score' }, tpl(rateCfg.summaryTitle).replace('{score}', score)),
      el('p', { class: 'bk__rate-summary-text' }, tpl(rateCfg.summaryText)),
      perfect ? el('p', { class: 'bk__rate-summary-bonus' }, tpl(rateCfg.perfectBonus)) : null,
    ].filter(Boolean));
    summaryWrap.classList.remove('bk__rate-summary--hidden');
    confettiBurst(90);
    vibrate([30, 40, 60]);
  }

  const rateBlock = el('div', { class: 'bk__rate' },
    rateCfg.categories.map((cat, ci) => {
      const reply = el('p', { class: 'bk__rate-reply bk__rate-reply--hidden' });
      const valueEl = el('b', { class: 'bk__rate-value' }, '');
      const segs = [];
      const scale = el('div', { class: 'bk__rate-scale' },
        Array.from({ length: 10 }, (_, i) => {
          const seg = el('button', { class: 'bk__rate-seg', 'aria-label': String(i + 1) });
          seg.addEventListener('click', () => {
            values[ci] = i + 1;
            segs.forEach((s, si) => s.classList.toggle('bk__rate-seg--on', si <= i));
            valueEl.textContent = String(i + 1);
            const v = i + 1;
            const text = v >= 9 ? cat.high : v >= 5 ? cat.mid : cat.low;
            reply.replaceChildren(
              el('b', {}, tpl(rateCfg.ownerReplyLabel) + ': '),
              tpl(text),
            );
            reply.classList.remove('bk__rate-reply--hidden');
            vibrate(12);
            onRated();
          });
          segs.push(seg);
          return seg;
        })
      );
      return el('div', { class: 'bk__rate-row' }, [
        el('div', { class: 'bk__rate-top' }, [el('span', {}, tpl(cat.label)), valueEl]),
        scale,
        reply,
      ]);
    })
  );

  const card = el('div', { class: 'bk' }, [
    el('header', { class: 'bk__topbar' }, [
      el('span', { class: 'bk__brand' }, ['Booking', el('span', { class: 'bk__brand-accent' }, '.heart')]),
      el('span', { class: 'bk__topbar-right' }, 'RUB · ru · ?'),
    ]),

    el('div', { class: 'bk__gallery' }, [
      el('div', { class: 'bk__photo' }, [
        el('span', { class: 'bk__photo-emoji' }, cfg.photoEmoji),
        el('span', { class: 'bk__badge' }, tpl(cfg.photoBadge)),
        el('span', { class: 'bk__count' }, tpl(cfg.photoCount)),
      ]),
      el('div', { class: 'bk__thumbs' },
        cfg.thumbs.map((t) => el('div', { class: 'bk__thumb' }, t))),
    ]),

    el('div', { class: 'bk__body' }, [
      el('div', { class: 'bk__starline' }, [
        el('span', { class: 'bk__stars' }, '★'.repeat(cfg.stars)),
        el('span', { class: 'bk__genius' }, tpl(cfg.badge)),
      ]),
      el('div', { class: 'bk__titlerow' }, [
        el('div', {}, [
          el('h1', { class: 'bk__name' }, tpl(cfg.hotelName)),
          el('p', { class: 'bk__location' }, tpl(cfg.location)),
        ]),
        el('div', { class: 'bk__rating' }, [
          el('span', { class: 'bk__rating-label' }, [ratingLabelEl, ratingSubEl]),
          ratingScoreEl,
        ]),
      ]),
      el('p', { class: 'bk__listing-note' }, tpl(cfg.listingNote)),

      section(rateCfg.title),
      el('p', { class: 'bk__rate-subtitle' }, tpl(rateCfg.subtitle)),
      rateBlock,
      summaryWrap,

      section(cfg.amenitiesTitle),
      el('div', { class: 'bk__amen' },
        cfg.amenities.map(([ico, label]) =>
          el('div', { class: 'bk__amen-item' }, [
            el('span', { class: 'bk__amen-ico' }, ico),
            el('span', {}, tpl(label)),
          ]))),

      section(cfg.roomTitle),
      el('div', { class: 'bk__room' }, [
        el('h3', { class: 'bk__room-name' }, tpl(cfg.roomName)),
        el('ul', { class: 'bk__room-list' },
          cfg.roomFeatures.map(([ico, f]) =>
            el('li', {}, [el('span', { class: 'bk__room-ico' }, ico), tpl(f)]))),
        el('p', { class: 'bk__scarcity' }, tpl(cfg.scarcity)),
        el('div', { class: 'bk__price' }, [
          el('span', { class: 'bk__price-old' }, cfg.priceOld),
          el('span', { class: 'bk__price-new' }, cfg.priceNew),
          el('small', { class: 'bk__price-note' }, tpl(cfg.priceNote)),
        ]),
      ]),

      section(cfg.rulesTitle),
      el('div', { class: 'bk__rules' },
        cfg.rules.map(([k, v]) =>
          el('div', { class: 'bk__rule' }, [
            el('span', { class: 'bk__rule-k' }, tpl(k)),
            el('span', { class: 'bk__rule-v' }, tpl(v)),
          ]))),

      ctaBtn,
      el('p', { class: 'bk__ctanote' }, tpl(cfg.ctaNote)),
    ]),
  ]);

  root.append(card);
};
