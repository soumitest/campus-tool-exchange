import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import StatusBadge from '../components/StatusBadge.jsx';
import ToolImage from '../components/ToolImage.jsx';
import { formatDate } from '../lib/format.js';

const MODES = [
  { key: 'mine', label: 'Meine Anfragen', url: '/reservations/mine' },
  { key: 'incoming', label: 'Anfragen an mich', url: '/reservations/incoming' },
];

const TABS = [
  { key: 'active', label: 'Offen & aktiv', statuses: ['pending', 'active'] },
  { key: 'completed', label: 'Abgeschlossen', statuses: ['completed'] },
  { key: 'cancelled', label: 'Storniert', statuses: ['cancelled', 'rejected'] },
];

export default function MyReservations() {
  const [data, setData] = useState({ mine: [], incoming: [] });
  const [mode, setMode] = useState('mine');
  const [tab, setTab] = useState('active');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.get('/reservations/mine'), api.get('/reservations/incoming')])
      .then(([mine, incoming]) => {
        setData({ mine: mine.data, incoming: incoming.data });
        // If nothing is open but someone asked for my tools, show that first.
        if (incoming.data.some((r) => r.status === 'pending')) setMode('incoming');
      })
      .catch(() => setError('Reservierungen konnten nicht geladen werden.'))
      .finally(() => setLoading(false));
  }, []);

  const pendingIncoming = data.incoming.filter((r) => r.status === 'pending').length;
  const activeTab = TABS.find((t) => t.key === tab);
  const filtered = data[mode].filter((r) => activeTab.statuses.includes(r.status));

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="mb-5 font-display text-2xl font-extrabold">Reservierungen</h1>

      <div className="mb-6 inline-flex rounded-full bg-gray-100 p-1 text-sm font-bold" role="tablist">
        {MODES.map((m) => (
          <button
            key={m.key}
            role="tab"
            aria-selected={mode === m.key}
            onClick={() => setMode(m.key)}
            className={`flex items-center gap-2 rounded-full px-4 py-2 transition ${mode === m.key ? 'bg-white text-brand-dark shadow-sm' : 'text-gray-500'}`}
          >
            {m.label}
            {m.key === 'incoming' && pendingIncoming > 0 && (
              <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] text-white">{pendingIncoming}</span>
            )}
          </button>
        ))}
      </div>

      <div className="mb-6 flex gap-6 overflow-x-auto border-b border-gray-100">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`whitespace-nowrap border-b-2 pb-3 text-sm font-bold transition
              ${tab === t.key ? 'border-brand text-brand-dark' : 'border-transparent text-gray-400'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && <div className="alert-error">{error}</div>}

      {loading ? (
        <p className="text-sm text-gray-400">Lädt…</p>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-gray-500">
          {mode === 'mine'
            ? <>Keine Anfragen in dieser Ansicht. <Link to="/" className="font-semibold text-brand-dark underline">Werkzeug finden</Link></>
            : 'Keine Anfragen für deine Werkzeuge in dieser Ansicht.'}
        </p>
      ) : (
        <div className="space-y-3">
          {filtered.map((r) => (
            <div key={r.id}>
              <Link
                to={`/reservations/${r.id}`}
                className="card flex items-center gap-4 p-4 transition hover:border-brand"
              >
                <ToolImage toolId={r.tool_id} category={r.tool_category} hasImage={r.has_image} className="h-14 w-14 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{r.tool_name}</p>
                  <p className="truncate text-xs text-gray-500">
                    {mode === 'mine' ? `von ${r.owner_name}` : `angefragt von ${r.requester_name}`}
                    {' · '}
                    {r.meeting_date ? `${formatDate(r.meeting_date)}, ${r.meeting_time}` : 'Termin offen'}
                  </p>
                </div>
                <StatusBadge status={r.status} />
              </Link>
              {['active', 'completed'].includes(r.status) && (
                <div className="mt-2 flex items-center gap-3 px-1">
                  <Link to={`/reservations/${r.id}/damage`} className="btn-danger !px-4 !py-1.5 text-xs">Schaden melden</Link>
                  {r.open_damage_reports > 0 && (
                    <Link to={`/reservations/${r.id}`} className="badge bg-red-50 text-red-600">
                      {r.open_damage_reports} {r.open_damage_reports === 1 ? 'Schadensmeldung offen' : 'Schadensmeldungen offen'}
                    </Link>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
