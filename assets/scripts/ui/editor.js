// Правка названия прямо на карточке: Enter сохраняет, Esc отменяет
import { MAX_TITLE } from '../core/tasks.js';

export function editTitle(card, onSave) {
  if (card.classList.contains('task--editing')) return;
  const title = card.querySelector('.task__title');
  const field = document.createElement('textarea');
  field.className = 'task__field';
  field.dir = 'auto';
  field.value = title.textContent;
  field.maxLength = MAX_TITLE;
  field.setAttribute('aria-label', 'Новое название задачи');

  let finished = false;
  function finish(save, returnFocus) {
    if (finished) return;
    finished = true;
    field.remove();
    card.classList.remove('task--editing');
    if (save) onSave(field.value.replace(/\s*\n\s*/g, ' '));
    // меню закрыто, поэтому фокус возвращается на кнопку «⋯»
    if (returnFocus) card.querySelector('.task__more').focus();
  }

  field.addEventListener('keydown', (event) => {
    if (event.isComposing) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      finish(true, true);
    }
    if (event.key === 'Escape') finish(false, true);
  });
  field.addEventListener('blur', () => finish(true, false));

  card.classList.add('task--editing');
  title.after(field);
  field.focus();
  field.select();
}
