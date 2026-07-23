// ============================================================
// Shows a single reservation's status and — once accepted by the
// owner — the meeting details (Treffpunkt, Datum, Uhrzeit).
// The tool owner can accept/reject a pending request from here.
// ============================================================
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

const STEPS = [
  { key: 'pending', label: 'Angefragt' },
  { key: 'active', label: 'Akzeptiert / Übergabe' },
  { key: 'completed', label: 'Rückgabe' },
];

export default function Reservation() {
  const { id } = useParams();
  const [reservation, setReservation] = useState(null);
  const [form, setForm] = useState({ meeting_location: '', meeting_date: '', meeting_time: '' });
  const { user } = useAuth();

  function load() {
    api.get(`/reservations/${id}`).then((res) => setReservation(res.data));
  }

  useEffect(load, [id]);

  async function updateStatus(status) {
    await api.patch(`/reservations/${id}/status`, { status, ...form });
    load();
  }

  if (!reservation) return <p className="p-10 text-center text-sm text-gray-400">Lädt…</p>;

  const isOwner = user?.id === reservation.owner_id;
  const stepIndex = ['pending', 'active', 'completed'].indexOf(
    ['rejected', 'cancelled'].includes(reservation.status) ? 'pending' : reservation.status
  );

  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <h2 className="mb-1 font-display text-xl font-extrabold">Reservierung: {reservation.tool_name}</h2>
      <p className="mb-6 text-sm text-gray-500">
        {isOwner ? `Angefragt von ${reservation.requester_name}` : `Verliehen von ${reservation.owner_name}`}
      </p>

      {/* Stepper */}
      <div className="mb-8 flex items-center">
        {STEPS.map((step, i) => (
          <div key={step.key} className="flex flex-1 items-center">
            <div className="flex flex-col items-center text-center">
              <div className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold
                ${i <= stepIndex ? 'bg-brand text-white' : 'bg-gray-100 text-gray-400'}`}>
                {i + 1}
              </div>
              <span className="mt-1 w-20 text-[10px] font-semibold text-gray-500">{step.label}</span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`mx-1 h-0.5 flex-1 ${i < stepIndex ? 'bg-brand' : 'bg-gray-200'}`} />
            )}
          </div>
        ))}
      </div>

      <div className="card p-6">
        <div className="mb-4 flex items-center justify-between">
          <StatusBadge status={reservation.status} />
        </div>

        {reservation.status === 'active' || reservation.status === 'completed' ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-brand-light p-3 text-brand-dark">
              <p className="text-[10px] text-gray-500">Treffpunkt</p>
              <p className="text-sm font-bold">{reservation.meeting_location || '–'}</p>
            </div>
            <div className="rounded-xl bg-brand-light p-3 text-brand-dark">
              <p className="text-[10px] text-gray-500">Datum</p>
              <p className="text-sm font-bold">{reservation.meeting_date || '–'}</p>
            </div>
            <div className="rounded-xl bg-brand-light p-3 text-brand-dark">
              <p className="text-[10px] text-gray-500">Uhrzeit</p>
              <p className="text-sm font-bold">{reservation.meeting_time || '–'}</p>
            </div>
          </div>
        ) : (
          <p className="text-sm text-gray-500">Sobald die Anfrage akzeptiert wird, erscheinen hier die Übergabedetails.</p>
        )}

        {/* Owner actions on a pending request */}
        {isOwner && reservation.status === 'pending' && (
          <div className="mt-6 border-t border-gray-100 pt-5">
            <p className="mb-3 text-xs font-bold text-gray-600">Übergabe festlegen und Anfrage akzeptieren</p>
            <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input className="input-field" placeholder="Treffpunkt" value={form.meeting_location}
                onChange={(e) => setForm({ ...form, meeting_location: e.target.value })} />
              <input className="input-field" type="date" value={form.meeting_date}
                onChange={(e) => setForm({ ...form, meeting_date: e.target.value })} />
              <input className="input-field" type="time" value={form.meeting_time}
                onChange={(e) => setForm({ ...form, meeting_time: e.target.value })} />
            </div>
            <div className="flex gap-3">
              <button onClick={() => updateStatus('active')} className="btn-primary flex-1">Anfrage akzeptieren</button>
              <button onClick={() => updateStatus('rejected')} className="btn-outline flex-1">Ablehnen</button>
            </div>
          </div>
        )}

        {reservation.status === 'active' && (
          <div className="mt-6 flex gap-3 border-t border-gray-100 pt-5">
            <button onClick={() => updateStatus('completed')} className="btn-primary flex-1">Als zurückgegeben markieren</button>
            <button onClick={() => updateStatus('cancelled')} className="btn-outline flex-1">Reservierung stornieren</button>
          </div>
        )}
      </div>

      <div className="mt-5 rounded-xl bg-gray-50 p-4 text-xs text-gray-500">
        🛡 Übergabe nur persönlich auf dem Campus — keine Weitergabe an Dritte.
      </div>
    </div>
  );
}
