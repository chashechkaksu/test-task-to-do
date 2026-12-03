// Даты хранятся строками ГГГГ-ММ-ДД по местному времени: их можно сравнивать как строки

export function toDateString(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export const toDate = (value) => {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
};

// только 2000–2099: иначе годится недонабранный год вроде 0002
export const isDate = (value) =>
  typeof value === 'string' && /^20\d{2}-\d{2}-\d{2}$/.test(value) && toDateString(toDate(value)) === value;

export function addDays(value, days) {
  const date = toDate(value);
  date.setDate(date.getDate() + days);
  return toDateString(date);
}

export const isOverdue = (task, today) => !task.done && task.due !== null && task.due < today;

export function formatDue(due, today) {
  if (due === today) return 'сегодня';
  if (due === addDays(today, 1)) return 'завтра';
  if (due === addDays(today, -1)) return 'вчера';
  const year = due.slice(0, 4) === today.slice(0, 4) ? undefined : 'numeric';
  return `до ${new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'long', year }).format(toDate(due))}`;
}
