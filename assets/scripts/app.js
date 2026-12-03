// Точка входа: связывает логику, хранилище и страницу
import { SETTINGS_KEY } from './core/colors.js';
import { plantStage } from './core/progress.js';
import { KEY, loadTasks, saveTasks } from './core/storage.js';
import { addTask, filterTasks, removeTask, renameTask, restoreTask, setColor, setPriority, toggleTask } from './core/tasks.js';
import { createColors } from './ui/colors.js';
import { editTitle } from './ui/editor.js';
import { createList } from './ui/list.js';
import { dropPetals, renderPlant } from './ui/plant.js';
import { createToast } from './ui/toast.js';

const $ = (selector) => document.querySelector(selector);

const EMPTY = {
  all: 'Задач пока нет. Напишите первую в поле выше.',
  active: 'Активных задач нет. Можно отдохнуть.',
  done: 'Выполненных задач пока нет.',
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
const renderList = createList(list, $('#task-template'));
const showToast = createToast($('.toast'));

let tasks = loadTasks(storage);
let filter = 'all';

function render() {
  const visible = filterTasks(tasks, filter);
  renderList(visible);
  renderPlant($('.side'), tasks);

  $('.board__empty').hidden = visible.length > 0;
  $('.board__empty').textContent = tasks.length ? EMPTY[filter] : EMPTY.all;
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

const idOf = (element) => element.closest('.task').dataset.id;

function startEditing(card) {
  editTitle(card, (title) => update(renameTask(tasks, card.dataset.id, title)));
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const id = crypto.randomUUID();
  let next = addTask(tasks, input.value, { id });
  if (next !== tasks) {
    next = setPriority(next, id, form.elements.priority.value);
    if (filter === 'done') filter = 'all'; // иначе новую задачу не будет видно
    update(next);
    form.reset();
  }
  input.focus();
});

list.addEventListener('change', ({ target }) => {
  if (target.matches('.task__check')) {
    keepFocus(target.closest('.task'), () => update(toggleTask(tasks, idOf(target))));
  }
  if (target.matches('.task__priority')) update(setPriority(tasks, idOf(target), target.value));
});

list.addEventListener('click', ({ target }) => {
  const card = target.closest('.task');
  if (target.matches('.task__edit')) startEditing(card);
  if (target.matches('.task__color')) colors.open(card.dataset.id);
  if (target.matches('.task__delete')) {
    const removed = tasks.find((task) => task.id === card.dataset.id);
    keepFocus(card, () => update(removeTask(tasks, removed.id)));
    showToast(`Удалено: «${removed.title}»`, () => update(restoreTask(tasks, removed)));
  }
});

list.addEventListener('dblclick', ({ target }) => {
  if (target.matches('.task__title')) startEditing(target.closest('.task'));
});

$('.filters').addEventListener('click', ({ target }) => {
  if (!target.dataset.filter) return;
  filter = target.dataset.filter;
  render();
});

// Изменения из другой вкладки, чтобы вкладки не затирали друг друга
window.addEventListener('storage', (event) => {
  if (event.key === SETTINGS_KEY || event.key === null) colors.reload();
  if (event.key !== KEY && event.key !== null) return;
  tasks = loadTasks(storage);
  render();
});

$('.board__date').textContent = new Intl.DateTimeFormat('ru', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
$('.board__warning').hidden = storage !== null;
render();
