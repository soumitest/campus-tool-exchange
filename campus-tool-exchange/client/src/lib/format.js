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
