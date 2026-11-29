import { useEffect, useState } from 'react';
import api from '../api/axios';
import StarRating from './StarRating.jsx';

// "Rate this app" card: shows the average + lets the user set/change their own rating.
export default function AppRating() {
  const [summary, setSummary] = useState({ average: 0, count: 0 });
  const [mine, setMine] = useState(0);
  const [comment, setComment] = useState('');
  const [msg, setMsg] = useState('');

  function loadSummary() {
    api.get('/ratings').then((r) => setSummary(r.data)).catch(() => {});
  }

  useEffect(() => {
    loadSummary();
    api.get('/ratings/me').then((r) => {
      if (r.data) {
        setMine(r.data.stars);
        setComment(r.data.comment || '');
      }
    }).catch(() => {});
  }, []);

  async function save(stars) {
    setMine(stars);
    setMsg('');
    try {
      await api.put('/ratings', { stars, comment });
      setMsg('Danke für deine Bewertung!');
      loadSummary();
    } catch (err) {
      setMsg(err.response?.data?.message || 'Bewertung fehlgeschlagen.');
    }
  }

  return (
    <div className="card mx-auto max-w-md p-6 text-center">
      <h3 className="mb-1 font-display text-lg font-extrabold">Bewerte die App</h3>
      <p className="mb-3 text-xs text-gray-400">Wie gefällt dir Campus Tool Exchange?</p>

      <StarRating value={mine} onChange={save} />

      <textarea
        className="input-field mt-3 text-left"
        rows={2}
        maxLength={500}
        placeholder="Optionaler Kommentar …"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
      />
      {mine > 0 && (
        <button onClick={() => save(mine)} className="btn-outline mt-2 !py-2 text-xs">Kommentar speichern</button>
      )}
      {msg && <p className="mt-2 text-xs font-semibold text-brand-dark">{msg}</p>}

      <div className="mt-4 flex items-center justify-center gap-2 border-t border-gray-100 pt-4 text-sm text-gray-500">
        <StarRating value={summary.average} readOnly size="text-lg" />
        <span className="font-bold text-gray-900">{summary.average || '–'}</span>
        <span>/ 5 · {summary.count} {summary.count === 1 ? 'Bewertung' : 'Bewertungen'}</span>
      </div>
    </div>
  );
}
