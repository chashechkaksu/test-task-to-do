// Окно цветов: палитры темы, цвета приоритетов и отдельной карточки
import { COLOR_TARGETS, DEFAULTS, PALETTES, hueColor, loadSettings, saveSettings } from '../core/colors.js';

const PALETTE_NAMES = { lavender: 'Лавандовая', kraft: 'Крафт', milk: 'Молочная', mint: 'Мятная', night: 'Ночная' };
const TARGET_NAMES = { high: 'Важно', medium: 'Средне', low: 'Не горит', none: 'Без приоритета' };

export function createColors({ panel, storage, getTask, setTaskColor, onSaveError }) {
  const $ = (selector) => panel.querySelector(selector);
  const root = document.documentElement;
  const wheel = $('.colors__wheel');
  const slider = $('.colors__hue');
  let settings = loadSettings(storage);
  let target = 'high';
  let taskId = null; // null: настраиваем тему, иначе одну карточку

  function apply() {
    root.dataset.palette = settings.palette;
    for (const name of COLOR_TARGETS) {
      if (name in settings.hues) root.style.setProperty(`--${name}`, hueColor(settings.hues[name]));
      else root.style.removeProperty(`--${name}`);
    }
  }

  function save() {
    apply();
    if (!saveSettings(storage, settings)) onSaveError();
    sync();
  }

  // показывает в окне то, что выбрано сейчас
  function sync() {
    panel.querySelectorAll('[data-palette-name]').forEach((button) => {
      button.setAttribute('aria-pressed', button.dataset.paletteName === settings.palette);
    });
    panel.querySelectorAll('[data-target]').forEach((button) => {
      button.setAttribute('aria-pressed', button.dataset.target === target);
    });
    const task = taskId && getTask(taskId);
    const hue = task ? task.color : settings.hues[target];
    const fallback = `var(--${task ? task.priority : target})`;
    wheel.style.setProperty('--picked', hue === null || hue === undefined ? fallback : hueColor(hue));
    if (hue !== null && hue !== undefined) slider.value = hue;
  }

  function paint(hue) {
    if (taskId) {
      setTaskColor(taskId, hue);
      sync();
    } else {
      settings = { ...settings, hues: { ...settings.hues, [target]: Math.round(hue) % 360 } };
      save();
    }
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
      settings = { palette, hues: {} };
      save();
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
  slider.addEventListener('input', () => paint(Number(slider.value)));

  $('.colors__reset').addEventListener('click', () => {
    if (taskId) {
      setTaskColor(taskId, null);
      sync();
    } else {
      settings = { palette: settings.palette, hues: {} };
      save();
    }
  });
  $('.colors__close').addEventListener('click', () => panel.hidePopover());

  apply();

  return {
    open(id = null) {
      taskId = id;
      panel.dataset.mode = id ? 'card' : 'theme';
      $('.colors__title').textContent = id ? 'Цвет этой карточки' : 'Цвета по приоритетам';
      $('.colors__reset').textContent = id ? 'Цвет по приоритету' : 'Вернуть цвета палитры';
      sync();
      panel.showPopover();
    },
    reload() {
      settings = storage ? loadSettings(storage) : DEFAULTS;
      apply();
    },
  };
}
