// Плашка «задача удалена» с отменой
const SHOW_MS = 8000;

export function createToast(root) {
  const text = root.querySelector('.toast__text');
  const button = root.querySelector('.toast__undo');
  let timer = null;
  let undo = null;

  function hide() {
    clearTimeout(timer);
    root.hidden = true;
    undo = null;
  }

  // пока курсор или фокус на плашке, она не исчезает
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (root.matches(':hover, :focus-within')) schedule();
      else hide();
    }, SHOW_MS);
  }

  button.addEventListener('click', () => {
    const action = undo;
    hide();
    action?.();
  });

  return function show(message, onUndo) {
    undo = onUndo;
    root.hidden = false;
    text.textContent = message;
    schedule();
  };
}
