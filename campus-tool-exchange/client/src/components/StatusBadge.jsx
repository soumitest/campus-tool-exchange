// Maps a reservation status to the right badge color + German label.
const STATUS_MAP = {
  pending: { label: 'Angefragt', className: 'badge-active' },
  active: { label: 'Aktiv', className: 'badge-active' },
  completed: { label: 'Abgeschlossen', className: 'badge-completed' },
  cancelled: { label: 'Storniert', className: 'badge-cancelled' },
  rejected: { label: 'Abgelehnt', className: 'badge-cancelled' },
};

export default function StatusBadge({ status }) {
  const info = STATUS_MAP[status] || { label: status, className: 'badge-active' };
  return <span className={`badge ${info.className}`}>{info.label}</span>;
}
