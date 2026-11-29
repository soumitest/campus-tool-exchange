// ============================================================
// Shows a single reservation: status, hand-over details and the
// actions each side is allowed to take.
//   owner     : accept (with Treffpunkt/Datum/Uhrzeit), reject,
//               mark as returned, cancel
//   requester : withdraw the request / cancel
// ============================================================
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import ToolImage from '../components/ToolImage.jsx';
import Chat from '../components/Chat.jsx';
import ReviewBox from '../components/ReviewBox.jsx';
import DamageSection from '../components/DamageSection.jsx';
import { ShieldIcon } from '../components/Icons.jsx';
import { formatDate } from '../lib/format.js';

const STEPS = [
  { key: 'pending', label: 'Angefragt' },
  { key: 'active', label: 'Akzeptiert / Übergabe' },
  { key: 'completed', label: 'Rückgabe' },
];

export default function Reservation() {
  const { id } = useParams();
  const [reservation, setReservation] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [form, setForm] = useState({ meeting_location: '', meeting_date: '', meeting_time: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { user } = useAuth();

  function load() {
    api.get(`/reservations/${id}`)
      .then((res) => setReservation(res.data))
      .catch(() => setNotFound(true));
  }
  useEffect(load, [id]);

  async function updateStatus(status, withDetails = false) {
    setError('');
    setBusy(true);
    try {
      await api.patch(`/reservations/${id}/status`, withDetails ? { status, ...form } : { status });
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Aktion fehlgeschlagen.');
    } finally {
      setBusy(false);
    }
  }

  if (notFound) {
    return (
      <div className="mx-auto max-w-md px-6 py-20 text-center">
        <h2 className="font-display text-xl font-extrabold">Reservierung nicht gefunden</h2>
        <p className="mt-2 text-sm text-gray-500">Du hast keinen Zugriff auf diese Reservierung oder sie existiert nicht.</p>
        <Link to="/my-reservations" className="btn-primary mt-6">Zu meinen Reservierungen</Link>
      </div>
    );
  }
  if (!reservation) return <p className="p-10 text-center text-sm text-gray-400">Lädt…</p>;

  const isOwner = user?.id === reservation.owner_id;
  const closed = ['rejected', 'cancelled'].includes(reservation.status);
  const stepIndex = ['pending', 'active', 'completed'].indexOf(closed ? 'pending' : reservation.status);
  const detailsReady = form.meeting_location.trim() && form.meeting_date && form.meeting_time;
  const partnerName = isOwner ? reservation.requester_name : reservation.owner_name;
  const partnerEmail = isOwner ? reservation.requester_email : reservation.owner_email;

  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <div className="mb-6 flex items-center gap-4">
        <ToolImage toolId={reservation.tool_id} category={reservation.tool_category} hasImage={reservation.has_image}
          alt={reservation.tool_name} className="h-16 w-16 shrink-0 rounded-xl" />
        <div className="min-w-0">
          <h1 className="truncate font-display text-xl font-extrabold">{reservation.tool_name}</h1>
          <p className="text-sm text-gray-500">
            {isOwner ? `Angefragt von ${reservation.requester_name}` : `Verliehen von ${reservation.owner_name}`}
          </p>
        </div>
      </div>

      {/* Stepper */}
      <ol className="mb-8 flex items-center" aria-label="Fortschritt">
        {STEPS.map((step, i) => (
          <li key={step.key} className="flex flex-1 items-center last:flex-none">
            <div className="flex flex-col items-center text-center">
              <div className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold
                ${closed ? 'bg-gray-100 text-gray-400' : i <= stepIndex ? 'bg-brand text-white' : 'bg-gray-100 text-gray-400'}`}>
                {i + 1}
              </div>
              <span className="mt-1 w-20 text-[10px] font-semibold text-gray-500">{step.label}</span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`mx-1 h-0.5 flex-1 ${!closed && i < stepIndex ? 'bg-brand' : 'bg-gray-200'}`} />
            )}
          </li>
        ))}
      </ol>

      <div className="card p-6">
        <div className="mb-4 flex items-center justify-between">
          <StatusBadge status={reservation.status} />
        </div>

        {error && <div className="alert-error" role="alert">{error}</div>}

        {reservation.status === 'active' || reservation.status === 'completed' ? (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-brand-light p-3 text-brand-dark">
                <p className="text-[10px] text-gray-500">Treffpunkt</p>
                <p className="text-sm font-bold">{reservation.meeting_location || '–'}</p>
              </div>
              <div className="rounded-xl bg-brand-light p-3 text-brand-dark">
                <p className="text-[10px] text-gray-500">Datum</p>
                <p className="text-sm font-bold">{formatDate(reservation.meeting_date)}</p>
              </div>
              <div className="rounded-xl bg-brand-light p-3 text-brand-dark">
                <p className="text-[10px] text-gray-500">Uhrzeit</p>
                <p className="text-sm font-bold">{reservation.meeting_time || '–'}</p>
              </div>
            </div>
            {partnerEmail && (
              <p className="mt-4 text-sm text-gray-600">
                Kontakt zu {partnerName}: <a className="font-semibold text-brand-dark underline" href={`mailto:${partnerEmail}`}>{partnerEmail}</a>
              </p>
            )}
          </>
        ) : reservation.status === 'pending' ? (
          <p className="text-sm text-gray-500">
            {isOwner
              ? 'Lege unten Treffpunkt, Datum und Uhrzeit fest und akzeptiere die Anfrage.'
              : 'Sobald die Anfrage akzeptiert wird, erscheinen hier die Übergabedetails.'}
          </p>
        ) : (
          <p className="text-sm text-gray-500">
            {reservation.status === 'rejected' ? 'Diese Anfrage wurde abgelehnt.' : 'Diese Reservierung wurde storniert.'}
          </p>
        )}

        {/* Owner: accept / reject a pending request */}
        {isOwner && reservation.status === 'pending' && (
          <div className="mt-6 border-t border-gray-100 pt-5">
            <p className="mb-3 text-xs font-bold text-gray-600">Übergabe festlegen und Anfrage akzeptieren</p>
            <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input className="input-field" placeholder="Treffpunkt" aria-label="Treffpunkt" maxLength={120} value={form.meeting_location}
                onChange={(e) => setForm({ ...form, meeting_location: e.target.value })} />
              <input className="input-field" type="date" aria-label="Datum" value={form.meeting_date}
                onChange={(e) => setForm({ ...form, meeting_date: e.target.value })} />
              <input className="input-field" type="time" aria-label="Uhrzeit" value={form.meeting_time}
                onChange={(e) => setForm({ ...form, meeting_time: e.target.value })} />
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <button disabled={busy || !detailsReady} onClick={() => updateStatus('active', true)} className="btn-primary flex-1">Anfrage akzeptieren</button>
              <button disabled={busy} onClick={() => updateStatus('rejected')} className="btn-outline flex-1">Ablehnen</button>
            </div>
          </div>
        )}

        {/* Requester: withdraw a pending request */}
        {!isOwner && reservation.status === 'pending' && (
          <div className="mt-6 border-t border-gray-100 pt-5">
            <button disabled={busy} onClick={() => updateStatus('cancelled')} className="btn-outline w-full">Anfrage zurückziehen</button>
          </div>
        )}

        {/* Active: owner marks as returned; both can cancel */}
        {reservation.status === 'active' && (
          <div className="mt-6 flex flex-col gap-3 border-t border-gray-100 pt-5 sm:flex-row">
            {isOwner && (
              <button disabled={busy} onClick={() => updateStatus('completed')} className="btn-primary flex-1">Als zurückgegeben markieren</button>
            )}
            <button disabled={busy} onClick={() => updateStatus('cancelled')} className="btn-outline flex-1">Reservierung stornieren</button>
          </div>
        )}
      </div>

      <DamageSection reservationId={reservation.id} canReport={['active', 'completed'].includes(reservation.status)} />

      {reservation.status === 'completed' && (
        <ReviewBox reservationId={reservation.id} partnerName={partnerName} initial={reservation.my_review} />
      )}

      <Chat reservationId={reservation.id} userId={user?.id} readOnly={closed} partnerName={partnerName} />

      <div className="mt-5 flex items-start gap-2 rounded-xl bg-gray-50 p-4 text-xs text-gray-500">
        <ShieldIcon width={16} height={16} className="mt-0.5 shrink-0" />
        Übergabe nur persönlich auf dem Campus — keine Weitergabe an Dritte.
      </div>
    </div>
  );
}
