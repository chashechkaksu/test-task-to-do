// Кнопки «Сохранить в файл» и «Загрузить из файла» в окне палитры
import { toDateString } from '../core/dates.js';
import { exportData, readData } from '../core/transfer.js';

const MAX_BYTES = 2 * 1024 * 1024;

export function createTransfer(panel, { getTasks, onImport }) {
  const file = panel.querySelector('.colors__file');
  const message = panel.querySelector('.colors__message');

  panel.querySelector('.colors__export').addEventListener('click', () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([exportData(getTasks())], { type: 'application/json' }));
    link.download = `zadachi-${toDateString(new Date())}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  });

  panel.querySelector('.colors__import').addEventListener('click', () => file.click());

  file.addEventListener('change', async () => {
    const [chosen] = file.files;
    if (!chosen) return;
    message.textContent = '';
    try {
      if (chosen.size > MAX_BYTES) throw new RangeError('Слишком большой файл');
      const added = onImport(readData(await chosen.text()));
      if (!added) message.textContent = 'Новых задач в файле нет.';
    } catch {
      message.textContent = 'Это не файл с задачами.';
    }
    file.value = ''; // чтобы тот же файл можно было выбрать ещё раз
  });

  panel.addEventListener('toggle', () => { message.textContent = ''; });
}
