// Точка входа: связывает логику, хранилище и страницу
import { fullDate } from './core/calendar.js';
import { hotkeyFor } from './core/commands.js';
import { SETTINGS_KEY } from './core/colors.js';
import { formatDue, toDateString } from './core/dates.js';
import { ganttRange, inRange } from './core/gantt.js';
import { createHolidays } from './core/holidays.js';
import { parseInput } from './core/parse.js';
import { plantStage } from './core/progress.js';
import { completeTask, setRepeat } from './core/repeat.js';
import { sampleTasks } from './core/samples.js';
import { KEY, isFirstVisit, loadTasks, saveTasks } from './core/storage.js';
import { addSubtask, removeSubtask, toggleSubtask } from './core/subtasks.js';
import { mergeTasks } from './core/transfer.js';
import { addTask, filterTasks, moveTask, removeTask, renameTask, restoreTask, searchTasks, setColor, setDue, setPriority, setStart } from './core/tasks.js';
import { createColors } from './ui/colors.js';
import { createCommands } from './ui/commands.js';
import { createDatePicker } from './ui/datepicker.js';
import { enableDrag } from './ui/drag.js';
import { createGantt } from './ui/gantt.js';
import { editTitle } from './ui/editor.js';
import { createList } from './ui/list.js';
import { createMonth } from './ui/month.js';
import { dropPetals, renderPlant } from './ui/plant.js';
import { createToast } from './ui/toast.js';
import { createTransfer } from './ui/transfer.js';

const $ = (selector) => document.querySelector(selector);

const EMPTY = {
  all: 'Задач пока нет. Напишите первую в поле выше.',
  active: 'Активных задач нет. Можно отдохнуть.',
  done: 'Выполненных задач пока нет.',
  today: 'На сегодня задач нет.',
  week: 'На эту неделю задач нет.',
  overdue: 'Просроченных задач нет. Отлично!',
};

// В некоторых режимах даже обращение к window.localStorage бросает ошибку
function getStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const storage = getStorage();
const form = $('.add');
const input = form.elements.title;
const list = $('.board__list');
const search = $('.search');
const renderList = createList(list, $('#task-template'), $('#step-template'));
const showToast = createToast($('.toast'));

const firstVisit = isFirstVisit(storage);
let tasks = firstVisit ? sampleTasks() : loadTasks(storage);
// сразу сохраняем: удалённые примеры не должны возвращаться
if (firstVisit) saveTasks(storage, tasks);
let filter = 'all';
let view = 'board';
let day = toDateString(new Date()); // выбранный день календаря
let ganttDay = day; // по нему выбираются две недели диаграммы

const holidays = createHolidays();
const renderMonth = createMonth($('.month'), {
  onSelect: selectDay,
  holidays,
  onHolidays: () => render(),
});

const renderGantt = createGantt($('.gantt'), {
  onShift(date) {
    ganttDay = date;
    render();
  },
  onOpen(id) {
    const check = list.querySelector(`[data-id="${CSS.escape(id)}"] .task__check`);
    check?.focus();
    check?.scrollIntoView({ block: 'center' });
  },
});

// под календарём лежат задачи выбранного дня, под Гантом — задачи двух недель
const visibleTasks = (all = tasks) => {
  let shown;
  if (view === 'month') shown = all.filter((task) => task.due === day);
  else if (view === 'gantt') shown = all.filter((task) => inRange(task, ganttRange(ganttDay)));
  else shown = filterTasks(all, filter);
  return searchTasks(shown, search.value);
};

function selectDay(date) {
  day = date;
  form.elements.due.value = date; // новая задача попадёт в этот день
  render();
}

function setView(next) {
  view = next;
  if (view === 'month') selectDay(day);
  else {
    form.elements.due.value = '';
    render();
  }
}

function renderDate() {
  $('.board__date').textContent = new Intl.DateTimeFormat('ru', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
}

function render() {
  const visible = visibleTasks();
  renderList(visible);
  renderPlant($('.side'), tasks);
  const calendar = view === 'month';
  $('.month').hidden = !calendar;
  $('.filters').hidden = view !== 'board';
  $('.gantt').hidden = view !== 'gantt';
  if (view === 'gantt') renderGantt(searchTasks(tasks, search.value), ganttDay);
  if (calendar) {
    renderMonth(searchTasks(tasks, search.value), day);
    const holiday = holidays.name(day);
    $('.month__selected').textContent = `Задачи на ${fullDate(day)}${holiday ? ` · ${holiday}` : ''}`;
  }
  document.querySelectorAll('[data-view]').forEach((button) => {
    button.setAttribute('aria-pressed', button.dataset.view === view);
  });

  $('.board__empty').hidden = visible.length > 0;
  let empty = tasks.length ? EMPTY[filter] : EMPTY.all;
  if (calendar) empty = 'На этот день задач нет.';
  if (view === 'gantt') empty = 'В эти две недели задач со сроком нет.';
  if (tasks.length && search.value.trim()) empty = 'Ничего не нашлось.';
  $('.board__empty').textContent = empty;
  $('.filters__count').textContent = `Осталось: ${filterTasks(tasks, 'active').length}`;
  document.querySelectorAll('[data-filter]').forEach((button) => {
    button.setAttribute('aria-pressed', button.dataset.filter === filter);
  });
}

function update(next) {
  if (next === tasks) return;
  const wasStage = plantStage(tasks);
  tasks = next;
  $('.board__warning').hidden = saveTasks(storage, tasks);
  render();
  if (wasStage !== 4 && plantStage(tasks) === 4) dropPetals();
}

// Если карточка с фокусом пропала из списка, фокус переходит к соседней
function keepFocus(card, change) {
  const neighbour = card.nextElementSibling ?? card.previousElementSibling;
  change();
  if (!card.isConnected) (neighbour?.querySelector('.task__check') ?? input).focus();
}

const colors = createColors({
  panel: $('.colors'),
  storage,
  getTask: (id) => tasks.find((task) => task.id === id),
  setTaskColor: (id, hue) => update(setColor(tasks, id, hue)),
  onSaveError: () => { $('.board__warning').hidden = false; },
});
$('.side__colors').addEventListener('click', () => colors.open());

createTransfer($('.colors'), {
  getTasks: () => tasks,
  // возвращает, сколько задач добавилось
  onImport(incoming) {
    const next = mergeTasks(tasks, incoming);
    const added = next.slice(tasks.length);
    if (!added.length) return 0;
    $('.colors').hidePopover();
    showFilter('all'); // чтобы добавленные было видно
    update(next);
    showToast(`Добавлено задач: ${added.length}`, () => {
      update(added.reduce((list, task) => removeTask(list, task.id), tasks));
    });
    return added.length;
  },
});

const openDatePicker = createDatePicker($('.picker'));
document.addEventListener('click', ({ target }) => {
  const button = target.closest('.date__button');
  if (button) openDatePicker(button.parentElement.querySelector('input'), button);
});

const idOf = (element) => element.closest('.task').dataset.id;
const stepOf = (element) => element.closest('.steps__item').dataset.step;

function openSteps(card) {
  card.querySelector('.task__menu').open = false;
  const block = card.querySelector('.steps');
  block.hidden = false;
  block.open = true;
  block.querySelector('.steps__input').focus();
}

function deleteStep(button) {
  const row = button.closest('.steps__item');
  const block = button.closest('.steps');
  const neighbour = row.nextElementSibling ?? row.previousElementSibling;
  update(removeSubtask(tasks, idOf(button), stepOf(button)));
  (neighbour?.querySelector('.steps__remove') ?? block.querySelector('.steps__input')).focus();
}

list.addEventListener('submit', (event) => {
  event.preventDefault();
  const field = event.target.elements.step;
  const next = addSubtask(tasks, idOf(field), field.value);
  if (next !== tasks) field.value = '';
  update(next);
});

function startEditing(card) {
  card.querySelector('.task__menu').open = false;
  editTitle(card, (title) => update(renameTask(tasks, card.dataset.id, title)));
}

let literal = false; // «оставить текстом» действует на одну задачу
const PRIORITY_NAMES = { high: 'Важно', medium: 'Средне', low: 'Не горит' };

function readInput() {
  const today = toDateString(new Date());
  return literal ? { title: input.value, due: null, priority: null } : parseInput(input.value, today);
}

function showHint() {
  const { due, priority } = readInput();
  const parts = [];
  if (due) parts.push(`Срок: ${formatDue(due, toDateString(new Date()))}`);
  if (priority) parts.push(PRIORITY_NAMES[priority]);
  $('.add__hint').hidden = parts.length === 0;
  $('.add__hint-text').textContent = parts.join(' · ');
}

input.addEventListener('input', () => {
  if (!input.value) literal = false;
  showHint();
});
$('.add__literal').addEventListener('click', () => {
  literal = true;
  showHint();
  input.focus();
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const id = crypto.randomUUID();
  const parsed = readInput();
  let next = addTask(tasks, parsed.title, { id });
  if (next !== tasks) {
    // написанное в тексте важнее значений в полях
    next = setPriority(next, id, parsed.priority ?? form.elements.priority.value);
    next = setDue(next, id, parsed.due ?? form.elements.due.value);
    const { due } = next.find((task) => task.id === id);
    // в календаре переходим к дню новой задачи; без срока показываем стикеры
    if (view !== 'board') {
      if (!due) view = 'board';
      else if (view === 'month') day = due;
      else ganttDay = due;
    }
    // если новая задача не попадает в текущий вид или поиск, показываем все
    if (!visibleTasks(next).some((task) => task.id === id)) {
      filter = 'all';
      search.value = '';
    }
    update(next);
    render();
    form.reset();
    literal = false;
    showHint();
    if (view === 'month') form.elements.due.value = day;
  }
  input.focus();
});

function check(card) {
  const before = tasks;
  keepFocus(card, () => update(completeTask(tasks, card.dataset.id)));
  if (tasks.length === before.length) return;
  const created = tasks.at(-1);
  // отмена: прежняя задача возвращается, копия исчезает
  showToast(`Следующий повтор: ${formatDue(created.due, toDateString(new Date()))}`, () => {
    const original = before.find((task) => task.id === card.dataset.id);
    update(removeTask(tasks, created.id).map((task) => (task.id === original.id ? original : task)));
  });
}

list.addEventListener('change', ({ target }) => {
  if (target.matches('.task__check')) {
    check(target.closest('.task'));
  }
  if (target.matches('.steps__check')) update(toggleSubtask(tasks, idOf(target), stepOf(target)));
  if (target.matches('.task__every')) update(setRepeat(tasks, idOf(target), target.value));
  if (target.matches('.task__priority')) update(setPriority(tasks, idOf(target), target.value));
  if (target.matches('.task__start')) {
    const card = target.closest('.task');
    keepFocus(card, () => update(setStart(tasks, card.dataset.id, target.value)));
    // начало позже срока поправляется: поле должно показать это
    target.value = tasks.find((task) => task.id === card.dataset.id)?.start ?? '';
  }
  if (target.matches('.task__date')) {
    keepFocus(target.closest('.task'), () => update(setDue(tasks, idOf(target), target.value)));
  }
});

list.addEventListener('click', ({ target }) => {
  const card = target.closest('.task');
  if (target.matches('.task__edit')) startEditing(card);
  if (target.matches('.task__addstep')) openSteps(card);
  if (target.matches('.steps__remove')) deleteStep(target);
  if (target.matches('.task__color')) colors.open(card.dataset.id);
  if (target.matches('.task__delete')) {
    const removed = tasks.find((task) => task.id === card.dataset.id);
    keepFocus(card, () => update(removeTask(tasks, removed.id)));
    showToast(`Удалено: «${removed.title}»`, () => update(restoreTask(tasks, removed)));
  }
});

list.addEventListener('keydown', ({ key, target }) => {
  const menu = target.closest('.task__menu');
  if (key !== 'Escape' || !menu?.open) return;
  // Esc сначала закрывает открытый список выбора, а не всё меню
  if (CSS.supports('selector(:open)') && target.closest('select:open')) return;
  menu.open = false;
  menu.querySelector('.task__more').focus();
});

// открытое меню закрывается кликом мимо него
document.addEventListener('click', ({ target }) => {
  document.querySelectorAll('.task__menu[open]').forEach((menu) => {
    // календарь лежит вне карточки, но относится к её меню
    if (!menu.contains(target) && !target.closest('.picker')) menu.open = false;
  });
});

list.addEventListener('dblclick', ({ target }) => {
  if (target.matches('.task__title')) startEditing(target.closest('.task'));
});

enableDrag(list, (id, targetId) => {
  update(moveTask(tasks, id, targetId));
  const visible = visibleTasks();
  const place = visible.findIndex((task) => task.id === id);
  if (place !== -1) $('.board__announce').textContent = `Задача «${visible[place].title}» на месте ${place + 1} из ${visible.length}`;
});

function showFilter(next) {
  filter = next;
  setView('board');
}

const commands = [
  { id: 'new', name: 'Новая задача', keys: 'N', run: () => input.focus() },
  { id: 'search', name: 'Поиск по задачам', keys: '/', run: () => search.focus() },
  { id: 'board', name: 'Показать задачи', keys: '1', run: () => setView('board') },
  { id: 'month', name: 'Открыть календарь', keys: '2', run: () => setView('month') },
  { id: 'gantt', name: 'Диаграмма Ганта', keys: '3', run: () => setView('gantt') },
  { name: 'Все задачи', run: () => showFilter('all') },
  { name: 'Активные задачи', run: () => showFilter('active') },
  { name: 'Выполненные задачи', run: () => showFilter('done') },
  { name: 'Задачи на сегодня', run: () => showFilter('today') },
  { name: 'Задачи на неделю', run: () => showFilter('week') },
  { name: 'Просроченные задачи', run: () => showFilter('overdue') },
  { name: 'Цвета темы', run: () => colors.open() },
];

const openCommands = createCommands($('.commands'), {
  commands,
  onAdd: (title) => {
    input.value = title;
    form.requestSubmit();
  },
});
$('.board__keys').addEventListener('click', openCommands);
if (/Mac/.test(navigator.platform)) $('.commands__shortcut').textContent = '⌘K';

// в этих элементах буквы и цифры — это ввод, а не команды
const TYPING = 'textarea, select, option, [contenteditable], input:not([type="checkbox"], [type="button"])';

document.addEventListener('keydown', (event) => {
  if (event.repeat || event.isComposing) return;
  const action = hotkeyFor(event, event.target.matches?.(TYPING));
  if (!action) return;
  // поверх открытого окна одиночные клавиши не действуют
  if (action !== 'menu' && document.querySelector('dialog[open], :popover-open')) return;
  event.preventDefault();
  if (action === 'menu') openCommands();
  else commands.find((command) => command.id === action).run();
});

$('.views').addEventListener('click', ({ target }) => {
  if (target.dataset.view) setView(target.dataset.view);
});

$('.filters').addEventListener('click', ({ target }) => {
  if (!target.dataset.filter) return;
  filter = target.dataset.filter;
  render();
});

search.addEventListener('input', render);

// вкладку могли оставить открытой на ночь: «сегодня» и просрочки пересчитываются
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  renderDate();
  render();
});

// Изменения из другой вкладки, чтобы вкладки не затирали друг друга
window.addEventListener('storage', (event) => {
  if (event.key === SETTINGS_KEY || event.key === null) colors.reload();
  if (event.key !== KEY && event.key !== null) return;
  tasks = loadTasks(storage);
  render();
});

renderDate();
$('.board__warning').hidden = storage !== null;
render();
