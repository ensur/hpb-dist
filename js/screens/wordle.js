/* Экран 5. Wordle с кодовыми словами из вашей жизни */
window.HPB_SCREENS = window.HPB_SCREENS || {};
window.HPB_SCREENS.wordle = function (root, api) {
  const { tpl, el, vibrate, confettiBurst } = api.util;
  const cfg = api.config.wordle;
  const MAX_ROWS = 6;
  const KB_ROWS = ['ЙЦУКЕНГШЩЗХЪ', 'ФЫВАПРОЛДЖЭ', '←ЯЧСМИТЬБЮ✓'];

  let wordIdx = 0;
  let row = 0, col = 0, locked = false;
  let cells = [], keyEls = {};

  const norm = (s) => s.toUpperCase().replace(/Ё/g, 'Е');

  const head = el('div', { class: 'wd__head' }, [
    el('div', { class: 'wd__logo' }, 'Wordle'),
    el('p', { class: 'wd__intro' }, tpl(cfg.intro)),
    el('h2', { class: 'wd__title' }),
    el('p', { class: 'wd__hint' }),
  ]);
  const gridEl = el('div', { class: 'wd__grid' });
  const kbEl = el('div', { class: 'wd__kb' });
  const overlay = el('div', { class: 'wd__overlay wd__overlay--hidden' });

  root.append(el('div', { class: 'wd' }, [head, gridEl, kbEl, overlay]));

  buildKeyboard();
  startWord();

  function word() { return norm(cfg.words[wordIdx].word); }

  function startWord() {
    row = 0; col = 0; locked = false;
    head.querySelector('.wd__title').textContent =
      'Кодовое слово ' + (wordIdx + 1) + ' из ' + cfg.words.length;
    head.querySelector('.wd__hint').textContent = 'Подсказка: ' + tpl(cfg.words[wordIdx].hint);
    const introEl = head.querySelector('.wd__intro');
    if (wordIdx > 0 && introEl) introEl.remove();

    const len = word().length;
    gridEl.style.setProperty('--cols', len);
    gridEl.replaceChildren();
    cells = [];
    for (let r = 0; r < MAX_ROWS; r++) {
      const rowCells = [];
      for (let c = 0; c < len; c++) {
        const cell = el('div', { class: 'wd__cell' });
        gridEl.append(cell);
        rowCells.push(cell);
      }
      cells.push(rowCells);
    }
    // сброс клавиатуры
    Object.values(keyEls).forEach((k) => (k.className = 'wd__key' + (k.dataset.wide ? ' wd__key--wide' : '')));
  }

  function buildKeyboard() {
    KB_ROWS.forEach((line) => {
      const rowEl = el('div', { class: 'wd__kb-row' });
      line.split('').forEach((ch) => {
        const isBack = ch === '←', isEnter = ch === '✓';
        const key = el('button', { class: 'wd__key' + (isBack || isEnter ? ' wd__key--wide' : '') },
          isBack ? '⌫' : isEnter ? 'ВВОД' : ch);
        if (isBack || isEnter) key.dataset.wide = '1';
        key.addEventListener('click', () => {
          if (isBack) onBackspace();
          else if (isEnter) onEnter();
          else onLetter(ch);
        });
        if (!isBack && !isEnter) keyEls[ch] = key;
        rowEl.append(key);
      });
      kbEl.append(rowEl);
    });

    window.addEventListener('keydown', onPhysical);
  }

  function onPhysical(e) {
    if (e.key === 'Enter') return onEnter();
    if (e.key === 'Backspace') return onBackspace();
    const ch = norm(e.key);
    if (/^[А-Я]$/.test(ch)) onLetter(ch);
  }

  function onLetter(ch) {
    if (locked || col >= word().length) return;
    const cell = cells[row][col];
    cell.textContent = ch;
    cell.classList.add('wd__cell--filled');
    col++;
  }

  function onBackspace() {
    if (locked || col === 0) return;
    col--;
    const cell = cells[row][col];
    cell.textContent = '';
    cell.classList.remove('wd__cell--filled');
  }

  function onEnter() {
    if (locked) return;
    const len = word().length;
    if (col < len) { shakeRow(); return; }

    const guess = cells[row].map((c) => c.textContent).join('');
    const target = word();
    const status = score(guess, target);

    locked = true;
    status.forEach((st, i) => {
      setTimeout(() => {
        cells[row][i].classList.add('wd__cell--' + st);
        paintKey(guess[i], st);
        if (i === len - 1) afterReveal(guess === target);
      }, i * 260);
    });
  }

  function score(guess, target) {
    const res = Array(guess.length).fill('absent');
    const pool = {};
    for (let i = 0; i < target.length; i++) {
      if (guess[i] === target[i]) res[i] = 'correct';
      else pool[target[i]] = (pool[target[i]] || 0) + 1;
    }
    for (let i = 0; i < guess.length; i++) {
      if (res[i] === 'correct') continue;
      if (pool[guess[i]]) { res[i] = 'present'; pool[guess[i]]--; }
    }
    return res;
  }

  const KEY_RANK = { absent: 0, present: 1, correct: 2 };
  function paintKey(ch, st) {
    const key = keyEls[ch];
    if (!key) return;
    const cur = key.dataset.st;
    if (cur && KEY_RANK[cur] >= KEY_RANK[st]) return;
    key.dataset.st = st;
    key.classList.remove('wd__key--absent', 'wd__key--present', 'wd__key--correct');
    key.classList.add('wd__key--' + st);
  }

  function shakeRow() {
    cells[row].forEach((c) => {
      c.classList.remove('wd__cell--shake');
      void c.offsetWidth;
      c.classList.add('wd__cell--shake');
    });
    vibrate([50, 30, 50]);
  }

  function afterReveal(won) {
    if (won) {
      cells[row].forEach((c, i) =>
        setTimeout(() => c.classList.add('wd__cell--bounce'), i * 80));
      vibrate([30, 40, 30, 40, 90]);
      confettiBurst(60);
      setTimeout(() => showCard(true), 900);
      return;
    }
    row++;
    col = 0;
    if (row >= MAX_ROWS) { setTimeout(() => showCard(false), 400); return; }
    locked = false;
  }

  function showCard(won) {
    const w = cfg.words[wordIdx];
    const last = wordIdx === cfg.words.length - 1;
    overlay.replaceChildren(
      el('div', { class: 'wd__card' }, [
        el('div', { class: 'wd__card-word' }, won ? norm(w.word) : 'Это было: ' + norm(w.word)),
        el('p', { class: 'wd__card-note' }, won ? 'Именно!' : 'Не угадала — и неважно, сегодня твой день 💛'),
        el('p', { class: 'wd__card-memory' }, tpl(w.memory)),
        el('button', {
          class: 'btn btn--wordle',
          onclick: () => {
            overlay.classList.add('wd__overlay--hidden');
            if (last) { finish(); return; }
            wordIdx++;
            startWord();
          },
        }, last ? 'Дальше →' : 'Следующее слово →'),
      ])
    );
    overlay.classList.remove('wd__overlay--hidden');
  }

  function finish() {
    window.removeEventListener('keydown', onPhysical);
    overlay.replaceChildren(
      el('div', { class: 'wd__card' }, [
        el('div', { class: 'wd__card-word' }, tpl(cfg.doneTitle)),
        el('p', { class: 'wd__card-memory' }, tpl(cfg.doneText)),
        el('button', { class: 'btn btn--wordle', onclick: () => api.next() }, tpl(cfg.doneCta)),
      ])
    );
    overlay.classList.remove('wd__overlay--hidden');
    confettiBurst(120);
  }
};
