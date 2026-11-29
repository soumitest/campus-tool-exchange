import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api from '../api/axios';

function fmt(sql) {
  const d = new Date(`${sql.replace(' ', 'T')}Z`);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('de-DE');
}
function fmtIso(iso) {
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

// List of damage reports of one reservation + the button to file a new one.
export default function DamageSection({ reservationId, canReport }) {
  const [reports, setReports] = useState([]);
  const [zoom, setZoom] = useState(null);
  const [error, setError] = useState('');
  const location = useLocation();

  const load = useCallback(() => {
    api.get(`/reservations/${reservationId}/damage-reports`).then((res) => setReports(res.data)).catch(() => {});
  }, [reservationId]);
  useEffect(load, [load]);

  useEffect(() => {
    if (!zoom) return undefined;
    const onKey = (e) => e.key === 'Escape' && setZoom(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoom]);

  async function resolve(id) {
    setError('');
    try {
      await api.patch(`/damage-reports/${id}/resolve`);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Aktion fehlgeschlagen.');
    }
  }

  if (!canReport && reports.length === 0) return null;

  return (
    <section className="card mt-5 p-5" aria-label="Schadensmeldungen">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-bold">Schadensmeldungen</h2>
        {canReport && <Link to={`/reservations/${reservationId}/damage`} className="btn-danger !px-4 !py-2 text-xs">Schaden melden</Link>}
      </div>

      {location.state?.reported && <div className="alert-ok mt-3" role="status">Schadensmeldung gesendet. Die andere Person wurde im Chat benachrichtigt.</div>}
      {error && <div className="alert-error mt-3" role="alert">{error}</div>}

      {reports.length === 0 ? (
        <p className="mt-3 text-xs text-gray-500">Keine Schadensmeldungen. Falls etwas kaputt geht oder fehlt, melde es hier.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {reports.map((r) => (
            <li key={r.id} className="rounded-xl border border-gray-100 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold">{r.type_label}</p>
                <span className={`badge ${r.status === 'open' ? 'bg-red-50 text-red-600' : 'badge-completed'}`}>
                  {r.status === 'open' ? 'Offen' : 'Erledigt'}
                </span>
              </div>
              <p className="text-[11px] text-gray-400">Gemeldet von {r.reporter_name} am {fmt(r.created_at)} · Schaden vom {fmtIso(r.damage_date)}</p>
              <p className="mt-2 whitespace-pre-line text-sm text-gray-700">{r.description}</p>
              {r.photos.length > 0 && (
                <div className="mt-3 flex gap-2">
                  {r.photos.map((src, i) => (
                    <button key={i} type="button" onClick={() => setZoom(src)} aria-label={`Foto ${i + 1} vergrößern`}>
                      <img src={src} alt={`Schadensfoto ${i + 1}`} className="h-20 w-20 rounded-lg object-cover" />
                    </button>
                  ))}
                </div>
              )}
              {r.status === 'open' && (
                <button onClick={() => resolve(r.id)} className="mt-3 text-xs font-semibold text-brand-dark underline">Als erledigt markieren</button>
              )}
            </li>
          ))}
        </ul>
      )}

      {zoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" role="dialog" aria-modal="true" onClick={() => setZoom(null)}>
          <img src={zoom} alt="Schadensfoto" className="max-h-full max-w-full rounded-xl" />
          <button className="absolute right-4 top-4 rounded-full bg-white px-3 py-1 text-sm font-bold" onClick={() => setZoom(null)}>Schließen</button>
        </div>
      )}
    </section>
  );
}
