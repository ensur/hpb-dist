/* Экран 6. Салют, который она запускает сама */
window.HPB_SCREENS = window.HPB_SCREENS || {};
window.HPB_SCREENS.fireworks = function (root, api) {
  const { tpl, el, vibrate } = api.util;
  const cfg = api.config.fireworks;

  const canvas = el('canvas', { class: 'fw__canvas' });
  const intro = el('p', { class: 'fw__intro' }, tpl(cfg.intro));
  const counter = el('div', { class: 'fw__counter' }, '✨ 0 / ' + cfg.compliments.length);
  const overlayText = el('div', { class: 'fw__compliment fw__compliment--hidden' });
  const finale = el('div', { class: 'fw__finale fw__finale--hidden' });

  root.append(el('div', { class: 'fw' }, [canvas, intro, counter, overlayText, finale]));

  const ctx = canvas.getContext('2d');
  let W, H, dpr;
  function resize() {
    dpr = window.devicePixelRatio || 1;
    W = root.clientWidth; H = root.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
  }
  resize();
  window.addEventListener('resize', resize);

  // Звёзды на фоне
  const stars = Array.from({ length: 110 }, () => ({
    x: Math.random(), y: Math.random() * 0.85,
    r: 0.4 + Math.random() * 1.1,
    ph: Math.random() * Math.PI * 2,
  }));

  const PALETTE = [0, 28, 45, 200, 210, 280, 320, 50];
  const rockets = [], particles = [];
  let shots = 0, autoMode = false, running = true;

  function launch(tx, ty) {
    rockets.push({
      x: tx, y: H + 8, tx, ty,
      vy: -(7.5 + Math.random() * 2.5),
      hue: PALETTE[(Math.random() * PALETTE.length) | 0],
      trail: [],
    });
  }

  function explode(x, y, hue) {
    const n = 90 + (Math.random() * 60 | 0);
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n + Math.random() * 0.1;
      const sp = 1.5 + Math.random() * 4.2;
      particles.push({
        x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 1, decay: 0.008 + Math.random() * 0.012,
        hue: hue + (-14 + Math.random() * 28),
        size: 1.6 + Math.random() * 1.6,
      });
    }
    vibrate(26);
  }

  function frame(t) {
    if (!running) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // лёгкий шлейф
    ctx.fillStyle = 'rgba(8, 8, 18, 0.22)';
    ctx.fillRect(0, 0, W, H);

    // звёзды
    for (const s of stars) {
      const a = 0.25 + 0.55 * Math.abs(Math.sin(t / 1400 + s.ph));
      ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(2) + ')';
      ctx.fillRect(s.x * W, s.y * H, s.r, s.r);
    }

    // ракеты
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.trail.push([r.x, r.y]);
      if (r.trail.length > 7) r.trail.shift();
      r.y += r.vy;
      r.x += (r.tx - r.x) * 0.08;
      ctx.strokeStyle = 'hsla(' + r.hue + ', 90%, 65%, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      r.trail.forEach(([px, py], j) => (j ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
      ctx.stroke();
      if (r.y <= r.ty) {
        rockets.splice(i, 1);
        explode(r.x, r.y, r.hue);
        if (Math.random() < 0.25) setTimeout(() => explode(r.x + 40 - Math.random() * 80, r.y - 30, (r.hue + 40) % 360), 180);
      }
    }

    // частицы
    ctx.globalCompositeOperation = 'lighter';
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx; p.y += p.vy;
      p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.035;
      p.life -= p.decay;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      ctx.fillStyle = 'hsla(' + p.hue + ', 95%, ' + (50 + 30 * p.life) + '%, ' + p.life.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  function showCompliment(text, x, y) {
    overlayText.textContent = text;
    overlayText.classList.remove('fw__compliment--hidden');
    // по горизонтали — всегда центр экрана, по вертикали — рядом со взрывом
    overlayText.style.left = W / 2 + 'px';
    overlayText.style.top = Math.min(Math.max(y - 60, 70), H - 140) + 'px';
    overlayText.classList.remove('fw__compliment--in');
    void overlayText.offsetWidth;
    overlayText.classList.add('fw__compliment--in');
  }

  let finaleShown = false;

  canvas.addEventListener('pointerdown', (e) => {
    if (autoMode) return;
    intro.classList.add('fw__intro--fade');
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = Math.min(e.clientY - rect.top, H * 0.75);
    launch(x, y);

    if (finaleShown) return; // после финала — просто салюты без подписей

    if (shots < cfg.compliments.length) {
      const text = tpl(cfg.compliments[shots]);
      setTimeout(() => showCompliment(text, x, y), 650);
    }
    shots++;
    counter.textContent = '✨ ' + Math.min(shots, cfg.compliments.length) + ' / ' + cfg.compliments.length;

    if (shots >= cfg.compliments.length) {
      autoMode = true;
      setTimeout(startFinale, 2400);
    }
  });

  function startFinale() {
    counter.classList.add('fw__counter--fade');
    overlayText.classList.add('fw__compliment--hidden');
    let n = 0;
    const iv = setInterval(() => {
      launch(W * (0.12 + Math.random() * 0.76), H * (0.12 + Math.random() * 0.4));
      if (++n >= 16) {
        clearInterval(iv);
        setTimeout(() => {
          finale.replaceChildren(
            el('h1', { class: 'fw__title' }, tpl(cfg.finaleTitle)),
            el('button', {
              class: 'fw__replay',
              onclick: () => { location.href = location.pathname; },
            }, tpl(cfg.replayLabel)),
          );
          finale.classList.remove('fw__finale--hidden');
          finaleShown = true;
          autoMode = false; // небо снова её: тапы запускают салюты
        }, 1600);
      }
    }, 380);
  }
};
