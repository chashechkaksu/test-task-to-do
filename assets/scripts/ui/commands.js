// Окно «Горячие клавиши»: список действий с клавишами и поиск по ним
import { filterCommands } from '../core/commands.js';
import { normalizeTitle } from '../core/tasks.js';

export function createCommands(dialog, { commands, onAdd }) {
  const input = dialog.querySelector('.commands__input');
  const list = dialog.querySelector('.commands__list');
  let shown = [];
  let active = 0;

  function mark(index) {
    active = (index + shown.length) % shown.length;
    [...list.children].forEach((item, position) => item.setAttribute('aria-selected', position === active));
    input.setAttribute('aria-activedescendant', `command-${active}`);
    list.children[active].scrollIntoView({ block: 'nearest' });
  }

  function render() {
    const title = normalizeTitle(input.value);
    shown = filterCommands(commands, input.value);
    // набранное всегда можно добавить как задачу
    if (title) shown = [...shown, { name: `Добавить задачу «${title}»`, run: () => onAdd(title) }];
    list.replaceChildren(...shown.map((command, index) => {
      const item = document.createElement('li');
      item.id = `command-${index}`;
      item.className = 'commands__item';
      item.setAttribute('role', 'option');
      const name = document.createElement('span');
      name.className = 'commands__name';
      name.textContent = command.name;
      item.append(name);
      if (command.keys) {
        const keys = document.createElement('kbd');
        keys.className = 'commands__key';
        keys.textContent = command.keys;
        item.append(keys);
      }
      return item;
    }));
    mark(0);
  }

  function run(index) {
    const command = shown[index];
    dialog.close(); // сначала закрыть: окно возвращает фокус, действие может увести его дальше
    command?.run();
  }

  input.addEventListener('input', render);
  input.addEventListener('keydown', (event) => {
    if (event.isComposing) return;
    if (event.key === 'ArrowDown') mark(active + 1);
    else if (event.key === 'ArrowUp') mark(active - 1);
    else if (event.key === 'Enter') run(active);
    else return;
    event.preventDefault();
  });
  list.addEventListener('click', ({ target }) => {
    const item = target.closest('.commands__item');
    if (item) run([...list.children].indexOf(item));
  });
  dialog.querySelector('.commands__close').addEventListener('click', () => dialog.close());
  // клик по затемнению
  dialog.addEventListener('click', ({ target }) => target === dialog && dialog.close());

  return function open() {
    if (dialog.open) return;
    input.value = '';
    dialog.showModal();
    render();
    input.focus();
  };
}
