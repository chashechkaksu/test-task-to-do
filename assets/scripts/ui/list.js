// Отрисовка списка. Существующие карточки не пересоздаются,
// поэтому фокус и анимации не сбиваются.

export function createList(listElement, template) {
  const cards = new Map(); // id задачи -> <li>

  function createCard(task) {
    const card = template.content.firstElementChild.cloneNode(true);
    card.dataset.id = task.id;
    card.dataset.tape = task.order % 4;
    return card;
  }

  function fill(card, task) {
    // textContent: название никогда не разбирается как HTML
    card.querySelector('.task__title').textContent = task.title;
    card.querySelector('.task__check').checked = task.done;
    card.querySelector('.task__delete').setAttribute('aria-label', `Удалить задачу «${task.title}»`);
    card.classList.toggle('task--done', task.done);
    card.classList.toggle(`task--${task.priority}`, task.priority !== 'none');
  }

  return function render(tasks) {
    const ids = new Set(tasks.map((task) => task.id));
    for (const [id, card] of cards) {
      if (!ids.has(id)) {
        card.remove();
        cards.delete(id);
      }
    }
    tasks.forEach((task, index) => {
      if (!cards.has(task.id)) cards.set(task.id, createCard(task));
      const card = cards.get(task.id);
      fill(card, task);
      if (listElement.children[index] !== card) listElement.insertBefore(card, listElement.children[index] ?? null);
    });
  };
}
