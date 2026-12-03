// Точка входа: связывает логику, хранилище и страницу
import { plantStage } from './core/progress.js';
import { KEY, loadTasks, saveTasks } from './core/storage.js';
import { addTask, removeTask, toggleTask } from './core/tasks.js';
import { createList } from './ui/list.js';
import { dropPetals, renderPlant } from './ui/plant.js';

const $ = (selector) => document.querySelector(selector);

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

let tasks = loadTasks(storage);

function render() {
  renderList(tasks);
  renderPlant($('.side'), tasks);
  $('.board__empty').hidden = tasks.length > 0;
}

function update(next) {
  const wasStage = plantStage(tasks);
  tasks = next;
  $('.board__warning').hidden = saveTasks(storage, tasks);
  render();
  if (wasStage !== 4 && plantStage(tasks) === 4) dropPetals();
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const next = addTask(tasks, input.value);
  if (next !== tasks) {
    update(next);
    form.reset();
  }
  input.focus();
});

list.addEventListener('change', (event) => {
  if (!event.target.matches('.task__check')) return;
  update(toggleTask(tasks, event.target.closest('.task').dataset.id));
});

list.addEventListener('click', (event) => {
  if (!event.target.matches('.task__delete')) return;
  const card = event.target.closest('.task');
  // Фокус переходит на соседнюю карточку, а не теряется вместе с кнопкой
  const neighbour = card.nextElementSibling ?? card.previousElementSibling;
  update(removeTask(tasks, card.dataset.id));
  (neighbour?.querySelector('.task__check') ?? input).focus();
});

// Изменения из другой вкладки, чтобы вкладки не затирали друг друга
window.addEventListener('storage', (event) => {
  if (event.key !== KEY && event.key !== null) return;
  tasks = loadTasks(storage);
  render();
});

$('.board__date').textContent = new Intl.DateTimeFormat('ru', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
$('.board__warning').hidden = storage !== null;
render();
