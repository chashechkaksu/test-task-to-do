import { expect, test } from '@playwright/test';

const errors = [];

test.beforeEach(async ({ page }) => {
  errors.length = 0;
  await page.addInitScript(() => {
    if (localStorage.getItem('todo.tasks') === null) localStorage.setItem('todo.tasks', '[]');
  });
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.goto('/');
});

test.afterEach(() => expect(errors).toEqual([]));

const add = async (page, title) => {
  await page.getByLabel('Новая задача').fill(title);
  await page.getByLabel('Новая задача').press('Enter');
};
const cards = (page) => page.locator('.task');
const openMenu = (page, title) => page.getByLabel(`Действия с задачей «${title}»`).click();

test('добавляет, отмечает, удаляет и помнит список после перезагрузки', async ({ page }) => {
  await expect(page.getByText('Задач пока нет')).toBeVisible();
  await add(page, 'Купить хлеб');
  await add(page, 'Полить цветы');
  await expect(cards(page)).toHaveCount(2);
  await expect(page.getByLabel('Новая задача')).toHaveValue('');

  await page.getByRole('checkbox', { name: 'Купить хлеб' }).check();
  await page.reload();
  await expect(page.getByRole('checkbox', { name: 'Купить хлеб' })).toBeChecked();
  await expect(page.getByRole('status')).toHaveText('Сделано 1 из 2');

  await openMenu(page, 'Купить хлеб');
  await page.getByRole('button', { name: 'Удалить задачу «Купить хлеб»' }).click();
  await page.reload();
  await expect(cards(page)).toHaveCount(1);
  await expect(page.getByRole('checkbox', { name: 'Полить цветы' })).not.toBeChecked();
});

test('не добавляет пустую задачу и выводит HTML как текст', async ({ page }) => {
  await add(page, '    ');
  await expect(cards(page)).toHaveCount(0);

  const title = '<img src=x onerror=alert(1)>';
  await add(page, title);
  await expect(page.locator('.task__title')).toHaveText(title);
  await expect(page.locator('.task img')).toHaveCount(0);
});

test('расцветает, когда всё сделано', async ({ page }) => {
  await add(page, 'Одна');
  await page.getByRole('checkbox', { name: 'Одна' }).check();
  await expect(page.getByRole('status')).toHaveText('Расцвело! Всё сделано');
});

test('не падает на испорченных данных', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('todo.tasks', 'сломано{'));
  await page.reload();
  await add(page, 'Новая');
  await expect(cards(page)).toHaveCount(1);
});

test('длинное слово не ломает вёрстку на телефоне', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await add(page, 'я'.repeat(200));
  const overflow = await page.evaluate(() => {
    const card = document.querySelector('.task');
    return card.scrollWidth - card.clientWidth;
  });
  expect(overflow).toBeLessThanOrEqual(1);
});

test('приоритет меняет цвет карточки и сохраняется', async ({ page }) => {
  await page.getByLabel('Приоритет новой задачи').selectOption('high');
  await add(page, 'Срочное');
  await expect(cards(page)).toHaveClass(/task--high/);
  await expect(page.getByLabel('Приоритет новой задачи')).toHaveValue('none');

  await openMenu(page, 'Срочное');
  await page.getByLabel('Приоритет задачи «Срочное»').selectOption('low');
  await page.reload();
  await expect(cards(page)).toHaveClass(/task--low/);
  await expect(cards(page)).not.toHaveClass(/task--high/);
});

test('редактирование: Enter сохраняет, Esc отменяет, пустое не стирает', async ({ page }) => {
  await add(page, 'Старое');
  const field = page.getByLabel('Новое название задачи');

  await page.locator('.task__title').dblclick();
  await field.fill('Новое');
  await field.press('Enter');
  await expect(page.locator('.task__title')).toHaveText('Новое');
  await expect(page.getByRole('checkbox', { name: 'Новое' })).not.toBeChecked();

  await openMenu(page, 'Новое');
  await page.getByRole('button', { name: 'Изменить задачу «Новое»' }).click();
  await field.fill('Лишнее');
  await field.press('Escape');
  await expect(page.locator('.task__title')).toHaveText('Новое');

  await openMenu(page, 'Новое');
  await page.getByRole('button', { name: 'Изменить задачу «Новое»' }).click();
  await field.fill('   ');
  await field.press('Enter');
  await page.reload();
  await expect(page.locator('.task__title')).toHaveText('Новое');
});

test('фильтры и счётчик', async ({ page }) => {
  await add(page, 'Первая');
  await add(page, 'Вторая');
  await page.getByRole('checkbox', { name: 'Первая' }).check();
  await expect(page.getByText('Осталось: 1')).toBeVisible();

  await page.getByRole('button', { name: 'Активные' }).click();
  await expect(page.locator('.task__title')).toHaveText(['Вторая']);
  await page.getByRole('checkbox', { name: 'Вторая' }).click();
  await expect(page.getByText('Активных задач нет')).toBeVisible();

  await page.getByRole('button', { name: 'Выполненные' }).click();
  await expect(cards(page)).toHaveCount(2);
  await add(page, 'Третья'); // новая задача должна быть видна
  await expect(cards(page)).toHaveCount(3);
});

test('удаление можно отменить, порядок сохраняется', async ({ page }) => {
  for (const title of ['Раз', 'Два', 'Три']) await add(page, title);
  await openMenu(page, 'Два');
  await page.getByRole('button', { name: 'Удалить задачу «Два»' }).click();
  await expect(cards(page)).toHaveCount(2);
  await page.getByRole('button', { name: 'Отменить' }).click();
  await page.reload();
  await expect(page.locator('.task__title')).toHaveText(['Раз', 'Два', 'Три']);
});

const background = (locator) => locator.evaluate((el) => getComputedStyle(el).backgroundColor);

test('палитра темы меняется и сохраняется', async ({ page }) => {
  const body = page.locator('body');
  const lavender = await background(body);
  await page.getByRole('button', { name: 'Цвета', exact: true }).click();
  await page.getByRole('button', { name: 'Мятная' }).click();
  expect(await background(body)).not.toBe(lavender);
  await page.locator('.colors').getByRole('button', { name: 'Применить' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'mint');
});

const wheel = (page) => page.getByRole('slider', { name: 'Оттенок' });
const press = (page, name) => page.locator('.colors').getByRole('button', { name, exact: true }).click();
const right = { position: { x: 160, y: 88 } };

test('свой цвет карточки: виден сразу, сохраняется только после «Применить», сбрасывается', async ({ page }) => {
  await add(page, 'Цветная');
  await add(page, 'Обычная');
  const first = cards(page).first();
  const plain = await background(first);
  const open = () => page.getByRole('button', { name: 'Цвет задачи «Цветная»' }).click();

  for (const leave of [() => press(page, 'Закрыть'), () => page.keyboard.press('Escape'), () => page.mouse.click(5, 5)]) {
    await open();
    await wheel(page).click(right);
    expect(await background(first)).not.toBe(plain); // предпросмотр
    await leave();
    await expect(page.locator('.colors')).toBeHidden();
    await expect.poll(() => background(first)).toBe(plain);
  }

  await open();
  await wheel(page).click(right);
  const colored = await background(first);
  await press(page, 'Применить');
  await expect(page.locator('.colors')).toBeHidden();
  expect(await background(cards(page).nth(1))).toBe(plain);
  await page.reload();
  expect(await background(first)).toBe(colored);

  await open();
  await press(page, 'Цвет по приоритету');
  await press(page, 'Применить');
  expect(await background(first)).toBe(plain);
});

test('палитра и цвет приоритета без «Применить» возвращаются', async ({ page }) => {
  await page.getByLabel('Приоритет новой задачи').selectOption('high');
  await add(page, 'Важная');
  const body = await background(page.locator('body'));
  const card = await background(cards(page));

  await page.getByRole('button', { name: 'Цвета', exact: true }).click();
  await press(page, 'Мятная');
  await wheel(page).focus();
  await page.keyboard.press('ArrowRight'); // с клавиатуры
  await page.keyboard.press('PageUp');
  expect(await background(page.locator('body'))).not.toBe(body);
  expect(await background(cards(page))).not.toBe(card);
  expect(await page.evaluate(() => localStorage.getItem('todo.settings'))).toBeNull();
  await press(page, 'Закрыть');
  await expect.poll(() => background(page.locator('body'))).toBe(body);
  await expect.poll(() => background(cards(page))).toBe(card);
});

test('пока окно цветов открыто, страница за ним не реагирует', async ({ page }) => {
  await add(page, 'Задача');
  await page.getByRole('button', { name: 'Цвет задачи «Задача»' }).click();
  const box = await page.locator('.task__check').boundingBox();
  const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x, y).closest('.task') !== null, [box.x + 5, box.y + 5]);
  expect(hit).toBe(false);
  expect(await page.evaluate(() => document.querySelector('.colors').matches(':modal'))).toBe(true);
});

test('длинная задача не растягивает соседние карточки', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await add(page, 'длинная задача '.repeat(13));
  await add(page, 'Ок');
  const [long, short] = await cards(page).evaluateAll((list) => list.map((card) => card.offsetHeight));
  expect(short).toBeLessThan(long);
});

test('квадратик и кружок цвета удобны для пальца', async ({ page }) => {
  await add(page, 'Задача');
  for (const selector of ['.task__tick', '.task__color']) {
    const size = await page.locator(selector).evaluate((el) => [el.offsetWidth, el.offsetHeight]);
    expect(Math.min(...size)).toBeGreaterThanOrEqual(44);
  }
});

test('направление текста определяется по содержимому', async ({ page }) => {
  await add(page, 'نور الهدى');
  await expect(page.locator('.task__title')).toHaveAttribute('dir', 'auto');
  await expect(page.locator('.task__title')).toHaveCSS('direction', 'rtl');
});

test('влетают только новые карточки, а не все после смены фильтра', async ({ page }) => {
  await add(page, 'Новая');
  await expect(cards(page)).toHaveClass(/task--enter/);
  await page.reload();
  await expect(cards(page)).not.toHaveClass(/task--enter/);
  await page.getByRole('button', { name: 'Выполненные' }).click();
  await page.getByRole('button', { name: 'Все' }).click();
  await expect(cards(page)).not.toHaveClass(/task--enter/);
});

// дата по местному времени со сдвигом в днях
const day = (shift) => {
  const date = new Date();
  date.setDate(date.getDate() + shift);
  return date.toLocaleDateString('sv');
};

test('срок сохраняется, просрочка выделяется, виды по срокам', async ({ page }) => {
  await page.getByLabel('Срок новой задачи').fill(day(0));
  await add(page, 'Сегодняшняя');
  await add(page, 'Без срока');
  await openMenu(page, 'Без срока');
  await page.getByLabel('Срок задачи «Без срока»').fill(day(-1));

  const late = cards(page).filter({ hasText: 'Без срока' });
  await expect(late).toHaveClass(/task--overdue/);
  await expect(late.locator('.task__due')).toHaveText('Просрочено: вчера');

  await page.reload();
  await page.getByRole('button', { name: 'Сегодня', exact: true }).click();
  await expect(page.locator('.task__title')).toHaveText(['Сегодняшняя']);
  await page.getByRole('button', { name: 'Просроченные' }).click();
  await expect(page.locator('.task__title')).toHaveText(['Без срока']);

  await page.getByRole('checkbox', { name: 'Без срока' }).click();
  await expect(page.getByText('Просроченных задач нет')).toBeVisible();
});

test('поиск, и новая задача не прячется за ним', async ({ page }) => {
  await add(page, 'Купить ёлку');
  await add(page, 'Отчёт');
  await page.getByLabel('Поиск по задачам').fill('елк');
  await expect(page.locator('.task__title')).toHaveText(['Купить ёлку']);
  await page.getByLabel('Поиск по задачам').fill('zzz');
  await expect(page.getByText('Ничего не нашлось')).toBeVisible();
  await add(page, 'Третья');
  await expect(page.getByLabel('Поиск по задачам')).toHaveValue('');
  await expect(cards(page)).toHaveCount(3);
});

test('фильтр «Завтра»', async ({ page }) => {
  await add(page, 'Врач завтра');
  await add(page, 'Сейчас сегодня');
  await page.getByRole('button', { name: 'Завтра', exact: true }).click();
  await expect(page.locator('.task__title')).toHaveText(['Врач']);
});

test('без даты задача ставится на сегодня, выбранная дата важнее', async ({ page }) => {
  await add(page, 'Без даты');
  await page.getByLabel('Срок новой задачи').fill(day(5));
  await add(page, 'С датой');
  await expect(cards(page).first().locator('.task__due')).toHaveText('сегодня');
  await expect(cards(page).nth(1).locator('.task__due')).not.toHaveText('сегодня');
});

test('сначала открыт фильтр «Сегодня», кнопки идут по близости срока', async ({ page }) => {
  await expect(page.locator('.filters__button')).toHaveText(['Сегодня', 'Завтра', 'Неделя', 'Все', 'Активные', 'Выполненные', 'Просроченные']);
  await expect(page.getByRole('button', { name: 'Сегодня', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('стикер не исчезает, пока в его меню меняют срок, и уходит после закрытия', async ({ page }) => {
  await add(page, 'Отчёт');
  await openMenu(page, 'Отчёт');
  await page.getByLabel('Срок задачи «Отчёт»').fill(day(-1));
  await expect(cards(page)).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(cards(page)).toHaveCount(0);
});

test('меню стикера у нижнего края экрана подкручивается и видно целиком', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  for (const title of ['Раз', 'Два', 'Три', 'Четыре', 'Пять']) await add(page, title);
  await page.evaluate(() => scrollTo(0, 0));
  await page.getByLabel('Действия с задачей «Пять»').click();
  await expect(page.getByRole('button', { name: 'Удалить задачу «Пять»' })).toBeInViewport({ ratio: 1 });
});
