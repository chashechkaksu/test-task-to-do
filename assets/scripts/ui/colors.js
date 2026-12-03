// Окно цветов: палитры темы, цвета приоритетов и отдельной карточки.
// Выбор сразу виден на странице, но сохраняется только по «Применить».
import { COLOR_TARGETS, DEFAULTS, PALETTES, hueColor, loadSettings, saveSettings } from '../core/colors.js';

const PALETTE_NAMES = { lavender: 'Лавандовая', kraft: 'Крафт', milk: 'Молочная', mint: 'Мятная', night: 'Ночная' };
const TARGET_NAMES = { high: 'Важно', medium: 'Средне', low: 'Не горит', none: 'Без приоритета' };

export function createColors({ panel, storage, getTask, setTaskColor, previewTaskColor, onSaveError }) {
  const $ = (selector) => panel.querySelector(selector);
  const root = document.documentElement;
  const wheel = $('.colors__wheel');
  let settings = loadSettings(storage); // сохранённое
  let draft = settings; // то, что сейчас примеряют в окне
  let cardHue; // примеряемый цвет карточки; undefined: не меняли
  let hue = 0; // где стоит колесо
  let target = 'high';
  let taskId = null; // null: настраиваем тему, иначе одну карточку

  function show(shown) {
    root.dataset.palette = shown.palette;
    for (const name of COLOR_TARGETS) {
      if (name in shown.hues) root.style.setProperty(`--${name}`, hueColor(shown.hues[name]));
      else root.style.removeProperty(`--${name}`);
    }
  }

  function preview(next) {
    draft = next;
    show(draft);
    sync();
  }

  // показывает в окне то, что выбрано сейчас
  function sync() {
    panel.querySelectorAll('[data-palette-name]').forEach((button) => {
      button.setAttribute('aria-pressed', button.dataset.paletteName === draft.palette);
    });
    panel.querySelectorAll('[data-target]').forEach((button) => {
      button.setAttribute('aria-pressed', button.dataset.target === target);
    });
    const task = taskId && getTask(taskId);
    let picked = draft.hues[target];
    if (task) picked = cardHue === undefined ? task.color : cardHue;
    const fallback = `var(--${task ? task.priority : target})`;
    const empty = picked === null || picked === undefined;
    wheel.style.setProperty('--picked', empty ? fallback : hueColor(picked));
    hue = empty ? 0 : picked;
    wheel.setAttribute('aria-valuenow', hue);
  }

  function paintCard(value) {
    cardHue = value;
    previewTaskColor(taskId, value);
    sync();
  }

  function paint(value) {
    const next = ((Math.round(value) % 360) + 360) % 360;
    if (taskId) paintCard(next);
    else preview({ ...draft, hues: { ...draft.hues, [target]: next } });
  }

  function createButton(label, data, onClick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'colors__button';
    button.textContent = label;
    Object.assign(button.dataset, data);
    button.addEventListener('click', onClick);
    return button;
  }

  $('.colors__palettes').append(...PALETTES.map((palette) =>
    createButton(PALETTE_NAMES[palette], { paletteName: palette }, () => {
      preview({ palette, hues: {} });
    })));

  $('.colors__targets').append(...COLOR_TARGETS.map((name) =>
    createButton(TARGET_NAMES[name], { target: name }, () => {
      target = name;
      sync();
    })));

  function pick(event) {
    const box = wheel.getBoundingClientRect();
    const angle = Math.atan2(event.clientY - box.top - box.height / 2, event.clientX - box.left - box.width / 2);
    paint(((angle * 180) / Math.PI + 450) % 360); // 0° сверху, как у conic-gradient
  }
  wheel.addEventListener('pointerdown', (event) => {
    wheel.setPointerCapture(event.pointerId);
    pick(event);
  });
  wheel.addEventListener('pointermove', (event) => {
    if (wheel.hasPointerCapture(event.pointerId)) pick(event);
  });
  const STEPS = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 45, PageDown: -45 };
  wheel.addEventListener('keydown', (event) => {
    if (!Object.hasOwn(STEPS, event.key)) return;
    event.preventDefault();
    paint(hue + STEPS[event.key]);
  });

  $('.colors__reset').addEventListener('click', () => {
    if (taskId) paintCard(null);
    else preview({ palette: draft.palette, hues: {} });
  });

  $('.colors__apply').addEventListener('click', () => {
    if (!taskId) {
      settings = draft;
      if (!saveSettings(storage, settings)) onSaveError();
    } else if (cardHue !== undefined) {
      setTaskColor(taskId, cardHue);
      cardHue = undefined;
    }
    panel.close();
  });
  $('.colors__close').addEventListener('click', () => panel.close());

  // щелчок по затемнению вокруг окна — то же, что «Закрыть»
  panel.addEventListener('pointerdown', (event) => {
    const box = panel.getBoundingClientRect();
    const outside = event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
    if (event.target === panel && outside) panel.close();
  });

  // как бы окно ни закрыли, неприменённое отменяется
  panel.addEventListener('close', () => {
    if (cardHue !== undefined) previewTaskColor(taskId, getTask(taskId)?.color ?? null);
    cardHue = undefined;
    draft = settings;
    show(settings);
  });

  show(settings);

  return {
    open(id = null) {
      taskId = id;
      cardHue = undefined;
      draft = settings;
      panel.dataset.mode = id ? 'card' : 'theme';
      $('.colors__title').textContent = id ? 'Цвет этой карточки' : 'Цвета по приоритетам';
      $('.colors__reset').textContent = id ? 'Цвет по приоритету' : 'Вернуть цвета палитры';
      sync();
      panel.showModal();
    },
    reload() {
      settings = storage ? loadSettings(storage) : DEFAULTS;
      draft = settings;
      show(settings);
    },
  };
}
