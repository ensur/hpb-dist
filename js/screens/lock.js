/* Экран 0. Замок: фото-подсказка, пароль, скачивание и расшифровка assets.enc.
   Пароль нигде не хранится — из него выводится ключ (PBKDF2), которым
   расшифровывается бандл с конфигом и фотографиями (AES-256-GCM). */
window.HPB_SCREENS = window.HPB_SCREENS || {};
window.HPB_SCREENS.lock = function (root, api) {
  const { el, vibrate } = api.util;

  const T = {
    question: 'Кто это?',
    placeholder: 'твой ответ',
    submit: 'Открыть',
    wrong: 'Неверный ответ. Попробуй ещё.',
    progress: 'Расшифровываем данные именинницы.',
    insecure: 'Эту страницу нужно открыть по защищённой ссылке (https) — иначе браузер не разрешает расшифровку.',
    broken: 'Не удалось загрузить данные. Проверь интернет и попробуй ещё раз.',
  };
  const norm = (s) => s.trim().toLowerCase().replace(/ё/g, 'е');
  let cachedBuf = null; // при повторной попытке бандл не скачивается заново

  const input = el('input', {
    class: 'lk__input', type: 'text',
    placeholder: T.placeholder,
    autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false',
  });
  const err = el('p', { class: 'lk__err' });
  const form = el('form', { class: 'lk__form' }, [
    input,
    el('button', { class: 'btn lk__btn', type: 'submit' }, T.submit),
    err,
  ]);

  const barFill = el('div', { class: 'lk__bar-fill' });
  const progress = el('div', { class: 'lk__progress lk__progress--hidden' }, [
    el('div', { class: 'lk__bar' }, [barFill]),
    el('p', { class: 'lk__progress-label' }, T.progress),
  ]);

  const card = el('div', { class: 'lk' }, [
    el('img', { class: 'lk__photo', src: 'photos/password.jpg', alt: '' }),
    el('h1', { class: 'lk__question' }, T.question),
    form,
    progress,
  ]);
  root.append(card);
  setTimeout(() => input.focus(), 400);

  const setP = (f) => { barFill.style.width = Math.round(f * 100) + '%'; };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const pw = norm(input.value);
    if (!pw) { shake(); return; }
    if (!(window.crypto && crypto.subtle)) { err.textContent = T.insecure; return; }

    err.textContent = '';
    form.classList.add('lk__form--hidden');
    progress.classList.remove('lk__progress--hidden');
    setP(0.02);

    try {
      await unlock(pw);
      setP(1);
      vibrate([30, 40, 60]);
      setTimeout(() => api.next(), 450);
    } catch (ex) {
      form.classList.remove('lk__form--hidden');
      progress.classList.add('lk__progress--hidden');
      setP(0);
      err.textContent = ex && ex.name === 'OperationError' ? T.wrong
        : cachedBuf ? T.wrong : T.broken;
      input.select();
      shake();
    }
  });

  function shake() {
    card.classList.remove('lk--shake');
    void card.offsetWidth;
    card.classList.add('lk--shake');
    vibrate([50, 30, 50]);
  }

  async function unlock(pw) {
    if (!cachedBuf) cachedBuf = await fetchProgress('assets.enc', (f) => setP(0.02 + f * 0.68));
    const buf = cachedBuf;
    const salt = new Uint8Array(buf.slice(0, 16)), iv = buf.slice(16, 28), data = buf.slice(28);
    setP(0.74);

    // KDF: 50 000 итераций SHA-256 над (salt || пароль) — то же делает build_assets.js
    let kdf = new Uint8Array([...salt, ...new TextEncoder().encode(pw)]);
    for (let i = 0; i < 50000; i++) {
      kdf = new Uint8Array(await crypto.subtle.digest('SHA-256', kdf));
      if ((i & 8191) === 0) setP(0.74 + 0.1 * (i / 50000));
    }
    const key = await crypto.subtle.importKey('raw', kdf, 'AES-GCM', false, ['decrypt']);
    setP(0.86);

    // при неверном пароле decrypt бросает OperationError
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data);
    setP(0.94);

    const bundle = JSON.parse(new TextDecoder().decode(plain));
    new Function(bundle.config)(); // выставляет window.HPB_CONFIG

    const map = {};
    for (const [path, b64] of Object.entries(bundle.files)) {
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      map[path] = URL.createObjectURL(new Blob([bytes], { type: 'image/jpeg' }));
    }
    const C = window.HPB_CONFIG;
    const re = (p) => map[p] || p;
    C.newspaper.photo = re(C.newspaper.photo);
    if (C.google.kpPhoto) C.google.kpPhoto = re(C.google.kpPhoto);
    C.captcha.photos = C.captcha.photos.map(re);
  }

  async function fetchProgress(url, onProgress) {
    const resp = await fetch(url, { cache: 'no-store' });
    if (!resp.ok) throw new Error('http ' + resp.status);
    const total = +resp.headers.get('Content-Length') || 0;
    if (!resp.body || !total) { const b = await resp.arrayBuffer(); onProgress(1); return b; }
    const reader = resp.body.getReader();
    const chunks = [];
    let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      got += value.length;
      onProgress(Math.min(1, got / total));
    }
    const out = new Uint8Array(got);
    let off = 0;
    for (const c of chunks) { out.set(c, off); off += c.length; }
    return out.buffer;
  }
};
