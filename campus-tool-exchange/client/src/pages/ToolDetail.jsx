import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext.jsx';
import ToolImage from '../components/ToolImage.jsx';
import RatingSummary from '../components/RatingSummary.jsx';
import Avatar from '../components/Avatar.jsx';
import { CATEGORY_LABEL, formatEuro } from '../lib/format.js';

export default function ToolDetail() {
  const { id } = useParams();
  const [tool, setTool] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [existingId, setExistingId] = useState(null);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    setTool(null);
    setNotFound(false);
    api.get(`/tools/${id}`)
      .then((res) => setTool(res.data))
      .catch(() => setNotFound(true));
  }, [id]);

  async function handleReserve() {
    setSending(true);
    setMessage({ type: '', text: '' });
    try {
      const res = await api.post('/reservations', { tool_id: tool.id });
      setMessage({ type: 'ok', text: 'Deine Reservierungsanfrage wurde gesendet.' });
      setTimeout(() => navigate(`/reservations/${res.data.id}`), 900);
    } catch (err) {
      setExistingId(err.response?.data?.reservation_id || null);
      setMessage({ type: 'error', text: err.response?.data?.message || 'Anfrage fehlgeschlagen.' });
    } finally {
      setSending(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm('Dieses Werkzeug wirklich löschen?')) return;
    try {
      await api.delete(`/tools/${tool.id}`);
      navigate('/my-tools');
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Löschen fehlgeschlagen.' });
    }
  }

  if (notFound) {
    return (
      <div className="mx-auto max-w-md px-6 py-20 text-center">
        <h2 className="font-display text-xl font-extrabold">Werkzeug nicht gefunden</h2>
        <p className="mt-2 text-sm text-gray-500">Es wurde vielleicht vom Besitzer gelöscht.</p>
        <Link to="/" className="btn-primary mt-6">Zur Startseite</Link>
      </div>
    );
  }
  if (!tool) return <p className="p-10 text-center text-sm text-gray-400">Lädt…</p>;

  const isOwner = user?.id === tool.owner_id;

  return (
    <div className="mx-auto max-w-5xl px-6 py-8 md:px-10">
      <p className="mb-5 text-xs text-gray-400">
        <Link to="/" className="hover:text-brand-dark">Startseite</Link> › {CATEGORY_LABEL[tool.category]} › <span className="font-semibold text-gray-700">{tool.name}</span>
      </p>

      <div className="grid gap-10 md:grid-cols-2">
        <div>
          <ToolImage toolId={tool.id} category={tool.category} hasImage={tool.has_image} alt={tool.name} className="h-72 rounded-2xl" />
          <div className="mt-6">
            <h2 className="mb-2 text-sm font-bold">Beschreibung</h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-gray-500">
              {tool.description || 'Keine Beschreibung angegeben.'}
            </p>
          </div>
        </div>

        <div>
          <h1 className="mb-2 font-display text-2xl font-extrabold">{tool.name}</h1>
          <span className={`badge ${tool.is_available ? 'badge-available' : 'badge-unavailable'}`}>
            {tool.is_available ? 'Verfügbar' : 'Verliehen'}
          </span>

          <Link to={`/users/${tool.owner_id}`} className="my-5 flex items-center gap-3 rounded-2xl bg-brand-light p-4 transition hover:shadow-soft">
            <Avatar userId={tool.owner_id} name={tool.owner_name} hasAvatar={tool.owner_has_avatar} className="h-11 w-11 text-sm" fallbackBg="bg-white" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold">{tool.owner_name}</p>
              <p className="text-xs text-gray-500">Campus {tool.owner_campus}</p>
            </div>
            <RatingSummary average={tool.owner_rating} count={tool.owner_review_count} />
          </Link>

          <div className="space-y-2 border-t border-gray-100 py-4 text-sm text-gray-600">
            <p><strong className="text-gray-900">Standort:</strong> {tool.location}</p>
            <p><strong className="text-gray-900">Kategorie:</strong> {CATEGORY_LABEL[tool.category]}</p>
            {tool.value_eur != null && <p><strong className="text-gray-900">Werkzeugwert:</strong> {formatEuro(tool.value_eur)}</p>}
            {tool.deposit_eur != null && <p><strong className="text-gray-900">Kaution:</strong> <span className="font-bold text-brand-dark">{formatEuro(tool.deposit_eur)}</span> <span className="text-xs text-gray-400">(wird bei der Übergabe direkt vereinbart)</span></p>}
          </div>

          {isOwner ? (
            <div className="mt-2 space-y-3">
              <p className="rounded-xl bg-gray-50 p-3 text-xs text-gray-500">Das ist dein eigenes Werkzeug. Anfragen findest du unter „Reservierungen“.</p>
              <div className="flex flex-wrap gap-3">
                <Link to={`/tools/${tool.id}/edit`} className="btn-primary flex-1">Bearbeiten</Link>
                <Link to="/my-reservations" className="btn-outline flex-1">Anfragen ansehen</Link>
                <button onClick={handleDelete} className="btn-danger flex-1">Löschen</button>
              </div>
            </div>
          ) : (
            <button
              onClick={handleReserve}
              disabled={!tool.is_available || sending}
              className="btn-primary mt-2 w-full"
            >
              {sending ? 'Wird gesendet…' : tool.is_available ? 'Reservierungsanfrage senden' : 'Aktuell verliehen'}
            </button>
          )}

          {message.text && (
            <p className={`mt-3 text-sm font-medium ${message.type === 'error' ? 'text-red-600' : 'text-brand-dark'}`} role="status">
              {message.text}{' '}
              {existingId && <Link to={`/reservations/${existingId}`} className="underline">Anfrage ansehen</Link>}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
