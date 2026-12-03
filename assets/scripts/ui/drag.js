// Перетаскивание карточек за «ручку»: Pointer Events работают и мышью, и пальцем.
// С клавиатуры карточка двигается стрелками.

const EDGE = 64; // у края экрана страница прокручивается сама
const SPEED = 10;
const STEPS = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };

export function enableDrag(list, onMove) {
  let drag = null;

  function frame() {
    const { card, x, y, startX, startY } = drag;
    if (y < EDGE) scrollBy(0, -SPEED);
    if (y > innerHeight - EDGE) scrollBy(0, SPEED);
    card.style.translate = `${x - startX}px ${y + scrollY - startY}px`;

    const target = document.elementsFromPoint(x, y)
      .map((element) => element.closest('.task'))
      .find((found) => found && found !== card) ?? null;
    if (target !== drag.target) {
      drag.target?.classList.remove('task--target');
      target?.classList.add('task--target');
      drag.target = target;
    }
    drag.request = requestAnimationFrame(frame);
  }

  function finish(save) {
    if (!drag) return;
    const { card, target, request } = drag;
    drag = null;
    cancelAnimationFrame(request);
    card.style.translate = '';
    card.classList.remove('task--dragging');
    target?.classList.remove('task--target');
    document.removeEventListener('keydown', cancelByEscape);
    if (save && target?.isConnected) onMove(card.dataset.id, target.dataset.id);
  }

  function cancelByEscape(event) {
    if (event.key === 'Escape') finish(false);
  }

  list.addEventListener('pointerdown', (event) => {
    const handle = event.target.closest('.task__handle');
    if (!handle || event.button !== 0 || drag) return;
    event.preventDefault(); // не выделять текст
    handle.focus();
    handle.setPointerCapture(event.pointerId);
    const card = handle.closest('.task');
    card.classList.add('task--dragging');
    drag = { card, target: null, x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY + scrollY };
    document.addEventListener('keydown', cancelByEscape);
    frame();
  });

  list.addEventListener('pointermove', (event) => {
    if (!drag) return;
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  list.addEventListener('pointerup', (event) => {
    if (!drag) return;
    drag.x = event.clientX;
    drag.y = event.clientY;
    cancelAnimationFrame(drag.request);
    frame(); // цель по месту, где отпустили
    finish(true);
  });
  list.addEventListener('pointercancel', () => finish(false));

  list.addEventListener('keydown', (event) => {
    const handle = event.target.closest('.task__handle');
    if (!handle || !(event.key in STEPS)) return;
    event.preventDefault();
    const card = handle.closest('.task');
    const neighbour = STEPS[event.key] < 0 ? card.previousElementSibling : card.nextElementSibling;
    if (!neighbour) return;
    onMove(card.dataset.id, neighbour.dataset.id);
    handle.focus(); // перенос узла в DOM снимает фокус
  });
}
