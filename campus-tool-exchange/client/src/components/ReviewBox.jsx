import { useState } from 'react';
import api from '../api/axios';
import StarRating from './StarRating.jsx';

// "Rate the other person" card, shown on a completed reservation.
export default function ReviewBox({ reservationId, partnerName, initial, onSaved }) {
  const [stars, setStars] = useState(initial?.stars || 0);
  const [comment, setComment] = useState(initial?.comment || '');
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [saving, setSaving] = useState(false);

  async function save() {
    if (!stars) return setMsg({ type: 'error', text: 'Bitte wähle zuerst Sterne aus.' });
    setSaving(true);
    setMsg({ type: '', text: '' });
    try {
      await api.put(`/reservations/${reservationId}/review`, { stars, comment });
      setMsg({ type: 'ok', text: initial ? 'Bewertung aktualisiert.' : 'Danke für deine Bewertung!' });
      onSaved?.({ stars, comment });
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'Bewertung fehlgeschlagen.' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card mt-5 p-5" aria-label="Bewertung">
      <h2 className="text-sm font-bold">Bewerte {partnerName}</h2>
      <p className="mb-3 text-xs text-gray-500">Wie lief die Übergabe? Deine Bewertung hilft anderen Studierenden.</p>
      <StarRating value={stars} onChange={setStars} size="text-3xl" />
      <textarea
        rows={2}
        maxLength={500}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Optionaler Kommentar …"
        aria-label="Kommentar zur Bewertung"
        className="input-field mt-3"
      />
      <div className="mt-3 flex items-center gap-3">
        <button onClick={save} disabled={saving} className="btn-primary !py-2 text-xs">
          {saving ? 'Speichert…' : initial ? 'Bewertung ändern' : 'Bewertung senden'}
        </button>
        {msg.text && <p className={`text-xs font-semibold ${msg.type === 'error' ? 'text-red-600' : 'text-brand-dark'}`} role="status">{msg.text}</p>}
      </div>
    </section>
  );
}
