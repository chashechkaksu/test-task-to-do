// Горячие клавиши и поиск действий. По event.code, чтобы работала любая раскладка.

const SINGLE = { KeyN: 'new', Slash: 'search', Digit1: 'board', Digit2: 'month', Digit3: 'gantt' };

// typing: фокус в поле ввода, там одиночные клавиши — это текст
export function hotkeyFor(event, typing = false) {
  if ((event.ctrlKey || event.metaKey) && event.code === 'KeyK' && !event.shiftKey && !event.altKey) return 'menu';
  if (typing || event.ctrlKey || event.metaKey || event.altKey) return null;
  // «?» на разных раскладках набирается по-разному
  if (event.key === '?' || (event.shiftKey && event.code === 'Slash')) return 'menu';
  if (event.shiftKey) return null;
  return SINGLE[event.code] ?? null;
}

const plain = (text) => text.toLowerCase().replaceAll('ё', 'е');

export function filterCommands(commands, query) {
  const words = plain(query).split(/\s+/).filter(Boolean);
  return commands.filter((command) => words.every((word) => plain(command.name).includes(word)));
}
