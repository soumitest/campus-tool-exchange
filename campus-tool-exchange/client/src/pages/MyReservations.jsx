import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import StatusBadge from '../components/StatusBadge.jsx';

const TABS = [
  { key: 'active', label: 'Aktiv', statuses: ['pending', 'active'] },
  { key: 'completed', label: 'Abgeschlossen', statuses: ['completed'] },
  { key: 'cancelled', label: 'Storniert', statuses: ['cancelled', 'rejected'] },
];

export default function MyReservations() {
  const [reservations, setReservations] = useState([]);
  const [tab, setTab] = useState('active');

  useEffect(() => {
    api.get('/reservations/mine').then((res) => setReservations(res.data));
  }, []);

  const activeTab = TABS.find((t) => t.key === tab);
  const filtered = reservations.filter((r) => activeTab.statuses.includes(r.status));

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <h2 className="mb-5 font-display text-2xl font-extrabold">Meine Reservierungen</h2>

      <div className="mb-6 flex gap-6 border-b border-gray-100">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`border-b-2 pb-3 text-sm font-bold transition
              ${tab === t.key ? 'border-brand text-brand-dark' : 'border-transparent text-gray-400'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-gray-400">Keine Reservierungen in dieser Kategorie.</p>
      ) : (
        <div className="space-y-3">
          {filtered.map((r) => (
            <Link
              key={r.id}
              to={`/reservations/${r.id}`}
              className="card flex items-center gap-4 p-4 transition hover:border-brand"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-light text-xl">🔧</div>
              <div className="flex-1">
                <p className="text-sm font-bold">{r.tool_name}</p>
                <p className="text-xs text-gray-400">
                  mit {r.owner_name} · {r.meeting_date ? `${r.meeting_date} · ${r.meeting_time || ''}` : 'Termin noch offen'}
                </p>
              </div>
              <StatusBadge status={r.status} />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
