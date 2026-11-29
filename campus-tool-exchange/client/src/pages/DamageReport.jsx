// "Schaden melden": form to report damage on a tool that was handed over.
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api/axios';
import ToolImage from '../components/ToolImage.jsx';
import { CameraIcon } from '../components/Icons.jsx';
import { DAMAGE_TYPES, formatEuro } from '../lib/format.js';
import { resizeImage } from '../lib/image.js';

const MAX_PHOTOS = 3;
const todayIso = () => new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD in local time

export default function DamageReport() {
  const { id } = useParams();
  const navigate = useNavigate();
  const fileRef = useRef(null);

  const [reservation, setReservation] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [type, setType] = useState('damaged');
  const [date, setDate] = useState(todayIso());
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState([]);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api.get(`/reservations/${id}`).then((res) => setReservation(res.data)).catch(() => setNotFound(true));
  }, [id]);

  async function addPhotos(e) {
    const files = Array.from(e.target.files || []).slice(0, MAX_PHOTOS - photos.length);
    e.target.value = '';
    setError('');
    try {
      const added = await Promise.all(files.filter((f) => f.type.startsWith('image/')).map((f) => resizeImage(f)));
      setPhotos((p) => [...p, ...added].slice(0, MAX_PHOTOS));
    } catch {
      setError('Ein Bild konnte nicht gelesen werden.');
    }
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    setSending(true);
    try {
      await api.post(`/reservations/${id}/damage-reports`, { damage_type: type, damage_date: date, description, photos });
      navigate(`/reservations/${id}`, { state: { reported: true } });
    } catch (err) {
      setError(err.response?.data?.message || 'Die Schadensmeldung konnte nicht gesendet werden.');
    } finally {
      setSending(false);
    }
  }

  if (notFound) {
    return (
      <div className="mx-auto max-w-md px-6 py-20 text-center">
        <h2 className="font-display text-xl font-extrabold">Reservierung nicht gefunden</h2>
        <Link to="/my-reservations" className="btn-primary mt-6">Zu meinen Reservierungen</Link>
      </div>
    );
  }
  if (!reservation) return <p className="p-10 text-center text-sm text-gray-400">Lädt…</p>;

  if (!['active', 'completed'].includes(reservation.status)) {
    return (
      <div className="mx-auto max-w-md px-6 py-20 text-center">
        <h2 className="font-display text-xl font-extrabold">Noch nicht möglich</h2>
        <p className="mt-2 text-sm text-gray-500">Eine Schadensmeldung ist erst nach der Übergabe des Werkzeugs möglich.</p>
        <Link to={`/reservations/${id}`} className="btn-primary mt-6">Zur Reservierung</Link>
      </div>
    );
  }

  const minDate = (reservation.created_at || '').slice(0, 10);
  const valid = description.trim().length >= 10 && date >= minDate && date <= todayIso();

  return (
    <div className="mx-auto max-w-xl px-6 py-10">
      <p className="mb-4 text-xs text-gray-400">
        <Link to={`/reservations/${id}`} className="hover:text-brand-dark">‹ Zurück zur Reservierung</Link>
      </p>
      <h1 className="mb-1 font-display text-2xl font-extrabold">Schaden melden</h1>
      <p className="mb-5 text-sm text-gray-500">
        Melde einen Schaden am Werkzeug. Die andere Person wird im Chat benachrichtigt. So schützt ihr euch beide vor Missverständnissen.
      </p>

      <div className="card mb-6 flex items-center gap-4 p-4">
        <ToolImage toolId={reservation.tool_id} category={reservation.tool_category} hasImage={reservation.has_image}
          alt={reservation.tool_name} className="h-16 w-16 shrink-0 rounded-xl" />
        <div className="min-w-0">
          <p className="truncate text-sm font-bold">{reservation.tool_name}</p>
          {reservation.tool_value_eur != null && <p className="text-xs text-gray-500">Werkzeugwert: {formatEuro(reservation.tool_value_eur)}</p>}
          {reservation.tool_deposit_eur != null && <p className="text-xs font-bold text-brand-dark">Kaution: {formatEuro(reservation.tool_deposit_eur)}</p>}
        </div>
      </div>

      {error && <div className="alert-error" role="alert">{error}</div>}

      <form onSubmit={submit} className="space-y-6">
        <fieldset>
          <legend className="mb-2 text-xs font-bold text-gray-600">Art des Schadens</legend>
          <div className="space-y-2">
            {DAMAGE_TYPES.map((t) => (
              <label key={t.key} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition
                ${type === t.key ? 'border-brand bg-brand-light font-semibold text-brand-dark' : 'border-gray-200 hover:border-brand'}`}>
                <input type="radio" name="damage_type" value={t.key} checked={type === t.key} onChange={() => setType(t.key)} className="accent-[#2E7D32]" />
                {t.label}
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="dmg-date" className="mb-1 block text-xs font-bold text-gray-600">Wann ist der Schaden entstanden?</label>
          <input id="dmg-date" type="date" required min={minDate} max={todayIso()} value={date} onChange={(e) => setDate(e.target.value)} className="input-field" />
        </div>

        <div>
          <label htmlFor="dmg-desc" className="mb-1 block text-xs font-bold text-gray-600">Schadensbeschreibung</label>
          <textarea id="dmg-desc" rows={4} required minLength={10} maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)}
            placeholder="Beschreibe, was passiert ist …" className="input-field" />
          <p className="mt-1 text-[11px] text-gray-400">Mindestens 10 Zeichen. {description.trim().length}/2000</p>
        </div>

        <div>
          <p className="mb-2 text-xs font-bold text-gray-600">Fotos (optional, bis zu {MAX_PHOTOS})</p>
          <input ref={fileRef} type="file" accept="image/*" multiple onChange={addPhotos} className="hidden" aria-label="Fotos auswählen" />
          {photos.length < MAX_PHOTOS && (
            <button type="button" onClick={() => fileRef.current?.click()}
              className="flex w-full flex-col items-center gap-1 rounded-2xl border-2 border-dashed border-gray-200 px-4 py-6 text-center transition hover:border-brand">
              <CameraIcon width={26} height={26} className="text-gray-500" />
              <span className="text-sm font-bold">Fotos hinzufügen</span>
              <span className="text-xs text-gray-500">Zeige den Schaden so deutlich wie möglich</span>
            </button>
          )}
          {photos.length > 0 && (
            <div className="mt-3 grid grid-cols-3 gap-3">
              {photos.map((src, i) => (
                <div key={i} className="relative">
                  <img src={src} alt={`Foto ${i + 1}`} className="h-24 w-full rounded-xl object-cover" />
                  <button type="button" onClick={() => setPhotos((p) => p.filter((_, j) => j !== i))}
                    aria-label={`Foto ${i + 1} entfernen`}
                    className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-xs font-bold text-white">×</button>
                </div>
              ))}
            </div>
          )}
        </div>

        <button type="submit" disabled={!valid || sending} className="btn-primary w-full">
          {sending ? 'Wird gesendet…' : 'Schadensmeldung absenden'}
        </button>
        <p className="text-center text-[11px] text-gray-400">
          Campus Tool Exchange vermittelt nur. Ersatz oder Kaution klärt ihr direkt miteinander; die App wickelt keine Zahlungen ab.
        </p>
      </form>
    </div>
  );
}
