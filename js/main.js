/* =========================================================
   «Глина» — общий JS
   1) Мобильное меню (не входит в 3 обязательные функции)
   2) Фильтр мастер-классов        (classes.html)
   3) Калькулятор стоимости        (prices.html)
   4) Корзина изделий              (shop.html)
   ========================================================= */

/* ---------- 1. Мобильное меню ---------- */
document.addEventListener('DOMContentLoaded', function () {
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.querySelector('.main-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      const open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }
});

/* =========================================================
   2. ФИЛЬТР МАСТЕР-КЛАССОВ
   Вход: уровень (select), дата (input date)
   Правило: показываем карточки, где уровень совпадает
            (или выбран «любой») И дата >= выбранной.
   Результат: видимые карточки + счётчик.
   Ошибка: нет совпадений → сообщение + кнопка сброса.
   ========================================================= */
function initClassFilter() {
  const levelSel = document.getElementById('filter-level');
  const dateInp = document.getElementById('filter-date');
  const cards = Array.from(document.querySelectorAll('[data-class-card]'));
  const status = document.getElementById('filter-status');
  const resetBtn = document.getElementById('filter-reset');
  if (!levelSel || !cards.length) return;

  function applyFilter() {
    const level = levelSel.value;
    const date = dateInp.value; // 'YYYY-MM-DD' или ''
    let visible = 0;

    cards.forEach(function (card) {
      const cardLevel = card.dataset.level;
      const cardDate = card.dataset.date; // 'YYYY-MM-DD'
      const levelOk = (level === 'any' || level === cardLevel);
      const dateOk = (!date || cardDate >= date);
      const show = levelOk && dateOk;
      card.style.display = show ? '' : 'none';
      if (show) visible++;
    });

    if (visible === 0) {
      status.textContent = 'По выбранным параметрам занятий нет. Попробуйте другой уровень или дату.';
      status.style.color = 'var(--err)';
      resetBtn.hidden = false;
    } else {
      status.textContent = 'Найдено занятий: ' + visible;
      status.style.color = 'var(--muted)';
      resetBtn.hidden = true;
    }
  }

  levelSel.addEventListener('change', applyFilter);
  dateInp.addEventListener('change', applyFilter);
  resetBtn.addEventListener('click', function () {
    levelSel.value = 'any';
    dateInp.value = '';
    applyFilter();
  });

  applyFilter();
}

/* =========================================================
   3. КАЛЬКУЛЯТОР СТОИМОСТИ
   Формула: итог = цена МК * кол-во человек
            (если человек >= 6 — скидка 10% как группа)
   Вход: выбор МК (select с data-price), число человек
   Результат: сумма, разбивка
   Ошибка: пусто / не число / <1 / >8 → сообщение, сумма не считается
   ========================================================= */
function initCalculator() {
  const mkSel = document.getElementById('calc-mk');
  const peopleInp = document.getElementById('calc-people');
  const result = document.getElementById('calc-result');
  const errorEl = document.getElementById('calc-error');
  if (!mkSel || !peopleInp || !result) return;

  function calc() {
    errorEl.textContent = '';
    result.innerHTML = '';

    const price = Number(mkSel.value);
    const raw = peopleInp.value.trim();
    const people = Number(raw);

    if (raw === '' || isNaN(people)) {
      errorEl.textContent = 'Введите количество человек числом.';
      return;
    }
    if (!Number.isInteger(people) || people < 1) {
      errorEl.textContent = 'Количество человек — целое число от 1.';
      return;
    }
    if (people > 8) {
      errorEl.textContent = 'В группе максимум 8 человек. Для большей группы напишите нам.';
      return;
    }

    let total = price * people;
    let note = '';
    if (people >= 6) {
      total = total * 0.9;
      note = ' (скидка 10% за группу от 6 человек)';
    }

    result.innerHTML =
      'Стоимость: <strong>' + total.toLocaleString('ru-RU') + ' ₽</strong>' +
      '<br><span class="hint">' + price.toLocaleString('ru-RU') + ' ₽ × ' + people + ' чел.' + note + '</span>' +
      '<br><span class="hint">Это учебный расчёт, оплата на сайте не проводится.</span>';
  }

  mkSel.addEventListener('change', calc);
  peopleInp.addEventListener('input', calc);
  calc();
}

/* =========================================================
   4. КОРЗИНА ИЗДЕЛИЙ
   Хранение: localStorage, ключ 'glina_cart'
   Формат: [{id, title, price, qty}]
   Действия: добавить, +1, −1, удалить, очистить, «оформить»
   Результат: строки товаров, подытог, итог, счётчики
   Ошибка: пустая корзина → сообщение и ссылка в каталог
   ========================================================= */
function initCart() {
  const list    = document.getElementById('cart-items');
  const footer  = document.getElementById('cart-footer');
  const message = document.getElementById('cart-message');
  const checkoutBtn = document.getElementById('cart-checkout');
  const clearBtn    = document.getElementById('cart-clear');

  // Если на странице нет блока корзины — выходим
  if (!list) return;

  const KEY = 'glina_cart';

  function readCart() {
    try {
      const raw = localStorage.getItem(KEY);
      const data = raw ? JSON.parse(raw) : [];
      return Array.isArray(data) ? data : [];
    } catch (e) {
      return [];
    }
  }

  function saveCart(items) {
    localStorage.setItem(KEY, JSON.stringify(items));
  }

  function money(n) {
    return Number(n).toLocaleString('ru-RU') + ' ₽';
  }

  function updateCounters(items) {
    const count = items.reduce((s, i) => s + i.qty, 0);
    document.querySelectorAll('[data-cart-count]').forEach(el => {
      el.textContent = count;
    });
  }

  function render() {
    const items = readCart();
    list.innerHTML = '';

    updateCounters(items);

    if (!items.length) {
      // Пустая корзина
      list.innerHTML =
        '<div class="cart-empty">' +
          '<b>Корзина пуста</b>' +
          'Добавьте изделие из каталога — оно появится здесь.' +
        '</div>' +
        '<a class="btn btn--ghost btn--full" href="#catalog">Перейти в каталог</a>';
      footer.hidden = true;
      return;
    }

    // Строки товаров
    let subtotal = 0;
    items.forEach(it => {
      const sum = it.price * it.qty;
      subtotal += sum;

      const row = document.createElement('div');
      row.className = 'cart-item';
      row.innerHTML =
        '<div class="cart-item-title">' + it.title + '</div>' +
        '<div class="cart-item-price">' + money(it.price) + ' за шт.</div>' +
        '<div class="cart-item-controls">' +
          '<div class="qty-stepper">' +
            '<button type="button" data-act="dec" data-id="' + it.id + '"' +
              (it.qty <= 1 ? ' disabled' : '') +
              ' aria-label="Уменьшить количество">−</button>' +
            '<span aria-live="polite">' + it.qty + '</span>' +
            '<button type="button" data-act="inc" data-id="' + it.id + '"' +
              ' aria-label="Увеличить количество">+</button>' +
          '</div>' +
          '<div class="cart-item-sum">' + money(sum) + '</div>' +
        '</div>' +
        '<div><button type="button" class="cart-item-remove" data-act="del" data-id="' + it.id + '">Удалить</button></div>';
      list.appendChild(row);
    });

    // Итоги
    footer.hidden = false;
    footer.querySelector('[data-cart-subtotal]').textContent = money(subtotal);
    footer.querySelector('[data-cart-total]').textContent = money(subtotal);

    if (message) message.innerHTML = '';
  }

  // Клики внутри корзины: +, −, удалить
  list.addEventListener('click', function (e) {
    const btn = e.target.closest('button[data-act]');
    if (!btn) return;

    const id = btn.dataset.id;
    const act = btn.dataset.act;
    let items = readCart();
    const idx = items.findIndex(i => String(i.id) === String(id));
    if (idx === -1) return;

    if (act === 'inc') items[idx].qty += 1;
    if (act === 'dec') items[idx].qty = Math.max(1, items[idx].qty - 1);
    if (act === 'del') items.splice(idx, 1);

    saveCart(items);
    render();
  });

  // Добавление из каталога
  document.querySelectorAll('[data-add-to-cart]').forEach(btn => {
    btn.addEventListener('click', function () {
      const id = btn.dataset.id;
      const title = btn.dataset.title;
      const price = Number(btn.dataset.price);
      if (!id || !title || !price) return;

      const items = readCart();
      const found = items.find(i => String(i.id) === String(id));
      if (found) {
        found.qty += 1;
      } else {
        items.push({ id, title, price, qty: 1 });
      }
      saveCart(items);
      render();

      // Короткая подсветка кнопки и сообщение
      const original = btn.textContent;
      btn.textContent = '✓ Добавлено';
      btn.disabled = true;
      setTimeout(() => {
        btn.textContent = original;
        btn.disabled = false;
      }, 1200);

      if (message) {
        message.innerHTML =
          '<div class="notice notice--ok">«' + title + '» в корзине.</div>';
      }
    });
  });

  // Очистить корзину
  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      if (!readCart().length) return;
      if (confirm('Удалить все товары из корзины?')) {
        saveCart([]);
        render();
      }
    });
  }

  // Оформить
  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', function () {
      const items = readCart();
      if (!items.length) return;
      const total = items.reduce((s, i) => s + i.price * i.qty, 0);
      if (message) {
        message.innerHTML =
          '<div class="notice notice--ok">' +
          'Заказ на сумму ' + money(total) + ' принят. ' +
          'Оплата и доставка не выполняются.' +
          '</div>';
      }
      message.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }

  // Первый рендер
  render();
}

/* =========================================================
   Запуск всех функций после загрузки страницы
   ========================================================= */
document.addEventListener('DOMContentLoaded', function () {
  initClassFilter();
  initCalculator();
  initCart();
});