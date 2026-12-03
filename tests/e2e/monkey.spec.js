// «Обезьяна»: случайные клики и ввод. После каждого шага проверяется, что экран
// не расходится с сохранёнными данными и в консоли нет ошибок.
import { expect, test } from '@playwright/test';

const STEPS = Number(process.env.MONKEY_STEPS ?? 150);
const SEEDS = (process.env.MONKEY_SEEDS ?? '1,2,3').split(',').map(Number);

function random(seed) {
  let state = seed;
  const next = () => (state = (state * 48271) % 2147483647) / 2147483647;
  return (list) => list[Math.floor(next() * list.length)];
}

const check = (page) => page.evaluate(() => {
  const problems = [];
  const tasks = JSON.parse(localStorage.getItem('todo.tasks') ?? '[]');
  const ids = new Set(tasks.map((task) => task.id));
  const cards = [...document.querySelectorAll('.task')];
  for (const card of cards) {
    const task = tasks.find((item) => item.id === card.dataset.id);
    if (!task) { problems.push('на экране карточка, которой нет в данных'); continue; }
    if (card.querySelector('.task__check').checked !== task.done) problems.push(`флажок расходится: ${task.title}`);
    const editing = card.classList.contains('task--editing');
    if (!editing && card.querySelector('.task__title').textContent !== task.title) problems.push('название расходится');
    if (card.querySelectorAll('.steps__item').length !== task.subtasks.length) problems.push('шаги расходятся');
    if (task.start && task.due && task.start > task.due) problems.push(`начало позже срока: ${task.title}`);
  }
  if (new Set(cards.map((card) => card.dataset.id)).size !== cards.length) problems.push('карточка показана дважды');
  if (ids.size !== tasks.length) problems.push('в данных повторяются id');
  const empty = !document.querySelector('.board__empty').hidden;
  if (empty === cards.length > 0) problems.push('надпись «пусто» не соответствует списку');
  if (document.documentElement.scrollWidth > innerWidth + 1) problems.push('горизонтальная прокрутка');
  return problems;
});

for (const seed of SEEDS) {
  test(`обезьяна ${seed}`, async ({ page }) => {
    test.setTimeout(60_000 + STEPS * 500);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
    await page.route('https://date.nager.at/**', (route) => route.fulfill({ json: [] }));
    await page.setViewportSize(seed % 2 ? { width: 1280, height: 800 } : { width: 360, height: 700 });
    await page.goto('/');

    const pick = random(seed);
    const texts = ['Дело', '   ', 'купить завтра !важно', 'в пятницу', '<img src=x onerror=alert(1)>', 'я'.repeat(220), '15.12'];
    const log = [];

    for (let step = 0; step < STEPS; step += 1) {
      const targets = page.locator('button:visible:enabled, input:visible:not([type="file"]), select:visible, summary:visible');
      const count = await targets.count();
      const target = targets.nth(pick([...Array(count).keys()]));
      const info = await target.evaluate((el) => `${el.tagName.toLowerCase()}.${el.className} ${el.type ?? ''}`, null, { timeout: 1000 }).catch(() => null);
      if (!info || info.includes('colors__import')) continue;
      log.push(info);
      const quick = { timeout: 700 };
      try {
        if (info.startsWith('select')) {
          const values = await target.locator('option').evaluateAll((list) => list.map((option) => option.value));
          await target.selectOption(pick(values), quick);
        } else if (info.endsWith(' date')) {
          await target.fill(pick(['', '2026-12-03', '2026-12-20', '2026-11-01', '2027-01-15']), quick);
        } else if (/ (text|search)$/.test(info)) {
          await target.fill(pick(texts), quick);
          if (pick([true, false])) await target.press('Enter', quick);
        } else if (info.endsWith(' range')) {
          await target.fill(String(pick([0, 90, 200, 359])), quick);
        } else {
          await target.click(quick);
        }
        if (pick([...Array(8).keys()]) === 0) await page.keyboard.press(pick(['Escape', 'Enter', 'Tab', 'ArrowRight', 'Digit2', 'Digit1', 'Control+KeyK']));
        if (pick([...Array(30).keys()]) === 0) await page.reload();
      } catch (error) {
        // элемент мог перекрыться открытым окном: это нормально
        if (!/Timeout|intercepts|detached|not visible|outside of the viewport/.test(error.message)) throw error;
        await page.keyboard.press('Escape');
      }
      const problems = await check(page);
      expect([...problems, ...errors], `шаг ${step}: ${log.slice(-6).join(' → ')}`).toEqual([]);
    }
  });
}
