// Small helpers shared by several pages.
export const CATEGORY_LABEL = {
  drills: 'Bohrmaschinen',
  screwdrivers: 'Schraubendreher',
  toolboxes: 'Werkzeugkoffer',
  measuring_tools: 'Messwerkzeuge',
  power_tools: 'Elektrowerkzeuge',
};

export function formatDate(iso) {
  if (!iso) return '–';
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function initials(name = '') {
  return name.split(' ').filter(Boolean).map((n) => n[0]).join('').slice(0, 2).toUpperCase();
}

// SQLite stores UTC as "YYYY-MM-DD HH:MM:SS" -> show it in the reader's local time.
export function formatMessageTime(sqlDate) {
  if (!sqlDate) return '';
  const d = new Date(`${sqlDate.replace(' ', 'T')}Z`);
  if (Number.isNaN(d.getTime())) return '';
  const time = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  if (new Date().toDateString() === d.toDateString()) return time;
  return `${d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })} ${time}`;
}

export const DAMAGE_TYPES = [
  { key: 'damaged', label: 'Werkzeug beschädigt' },
  { key: 'not_working', label: 'Werkzeug funktioniert nicht mehr' },
  { key: 'missing_accessory', label: 'Zubehör fehlt' },
  { key: 'lost', label: 'Werkzeug verloren' },
  { key: 'other', label: 'Sonstiges' },
];

export function formatEuro(n) {
  return `${Number(n).toLocaleString('de-DE')} €`;
}
