// Настройки цветов. Свои цвета хранятся числом (оттенком), а не строкой CSS:
// так из хранилища нельзя подсунуть в стили ничего постороннего.

export const SETTINGS_KEY = 'todo.settings';
export const PALETTES = ['lavender', 'kraft', 'milk', 'mint', 'night'];
export const COLOR_TARGETS = ['high', 'medium', 'low', 'none'];
export const DEFAULTS = { palette: 'lavender', hues: {} };

export function toHue(value) {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (value === '' || !Number.isFinite(Number(value))) return null;
  return ((Math.round(Number(value)) % 360) + 360) % 360;
}

export const hueColor = (hue) => `oklch(87% 0.09 ${hue})`;

export function loadSettings(storage) {
  try {
    const data = JSON.parse(storage.getItem(SETTINGS_KEY));
    const hues = {};
    for (const target of COLOR_TARGETS) {
      const hue = toHue(data?.hues?.[target]);
      if (hue !== null) hues[target] = hue;
    }
    return { palette: PALETTES.includes(data?.palette) ? data.palette : DEFAULTS.palette, hues };
  } catch {
    return { palette: DEFAULTS.palette, hues: {} };
  }
}

export function saveSettings(storage, settings) {
  try {
    storage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}
