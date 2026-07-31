/* Утилиты: DOM, шаблоны, конфетти, вибрация */
(function () {
  // конфиг появляется только после экрана-замка, поэтому берём его динамически
  const cfg = () => window.HPB_CONFIG;

  /** Подстановка {name}, {himName}, {city}, {age} в строки конфига */
  function tpl(s) {
    if (typeof s !== 'string') return s;
    const CFG = cfg();
    if (!CFG) return s;
    return s
      .replace(/\{nameGen\}/g, CFG.her.nameGenitive)
      .replace(/\{nameAccusative\}/g, CFG.her.nameAccusative)
      .replace(/\{name\}/g, CFG.her.name)
      .replace(/\{himNameGen\}/g, CFG.him.nameGenitive)
      .replace(/\{himName\}/g, CFG.him.name)
      .replace(/\{city\}/g, CFG.her.birthCity)
      .replace(/\{birthYear\}/g, CFG.her.birthDate.slice(0, 4))
      .replace(/\{ageYears\}/g, plural(calcAge(), ['год', 'года', 'лет']))
      .replace(/\{age\}/g, String(calcAge()));
  }

  /** plural(34, ['год','года','лет']) → '34 года' */
  function plural(n, [one, few, many]) {
    const m10 = n % 10, m100 = n % 100;
    const word = (m100 >= 11 && m100 <= 14) ? many
      : m10 === 1 ? one
      : (m10 >= 2 && m10 <= 4) ? few
      : many;
    return n + ' ' + word;
  }

  function calcAge() {
    const b = new Date(cfg().her.birthDate + 'T00:00:00');
    const now = new Date();
    let age = now.getFullYear() - b.getFullYear();
    const m = now.getMonth() - b.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age--;
    return age;
  }

  /** el('div', {class: 'x', onclick: fn}, [children|string]) */
  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
      else if (k === 'html') node.innerHTML = v;
      else node.setAttribute(k, v);
    }
    for (const child of [].concat(children)) {
      if (child == null) continue;
      node.append(child.nodeType ? child : document.createTextNode(child));
    }
    return node;
  }

  /** Печатающийся текст. Возвращает Promise. */
  function typewriter(node, text, speed = 65) {
    return new Promise((resolve) => {
      let i = 0;
      node.textContent = '';
      const t = setInterval(() => {
        node.textContent = text.slice(0, ++i);
        if (i >= text.length) { clearInterval(t); resolve(); }
      }, speed);
    });
  }

  function vibrate(pattern) {
    try { navigator.vibrate && navigator.vibrate(pattern); } catch (_) {}
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ── Конфетти ── */
  const layer = () => document.getElementById('confetti-layer');
  let confettiRunning = false;
  const pieces = [];
  const COLORS = ['#ff5e7e', '#ffd23f', '#3ec7ff', '#7be88b', '#c792ff', '#ff9f43'];

  function confettiBurst(n = 120) {
    const cv = layer();
    const dpr = window.devicePixelRatio || 1;
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
    for (let i = 0; i < n; i++) {
      pieces.push({
        x: innerWidth * Math.random(),
        y: -20 - Math.random() * innerHeight * 0.3,
        w: 6 + Math.random() * 6,
        h: 8 + Math.random() * 8,
        vy: 2 + Math.random() * 3.5,
        vx: -1.5 + Math.random() * 3,
        rot: Math.random() * Math.PI,
        vr: -0.15 + Math.random() * 0.3,
        color: COLORS[(Math.random() * COLORS.length) | 0],
      });
    }
    if (!confettiRunning) { confettiRunning = true; requestAnimationFrame(tick); }
  }

  function tick() {
    const cv = layer();
    const ctx = cv.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.save(); ctx.scale(dpr, dpr);
    for (let i = pieces.length - 1; i >= 0; i--) {
      const p = pieces[i];
      p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.vy += 0.02;
      if (p.y > innerHeight + 30) { pieces.splice(i, 1); continue; }
      ctx.save();
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    ctx.restore();
    if (pieces.length) requestAnimationFrame(tick);
    else { confettiRunning = false; ctx.clearRect(0, 0, cv.width, cv.height); }
  }

  window.HPB_UTIL = { tpl, el, typewriter, vibrate, sleep, confettiBurst, calcAge };
})();
