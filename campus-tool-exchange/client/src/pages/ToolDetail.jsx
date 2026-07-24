import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext.jsx';

const CATEGORY_ICON = {
  drills: '🔨', screwdrivers: '🪛', toolboxes: '🛠', measuring_tools: '📏', power_tools: '⚡',
};
const CATEGORY_LABEL = {
  drills: 'Bohrmaschinen', screwdrivers: 'Schraubendreher', toolboxes: 'Werkzeugkoffer',
  measuring_tools: 'Messwerkzeuge', power_tools: 'Elektrowerkzeuge',
};

export default function ToolDetail() {
  const { id } = useParams();
  const [tool, setTool] = useState(null);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    api.get(`/tools/${id}`).then((res) => setTool(res.data));
  }, [id]);

  async function handleReserve() {
    if (!user) return navigate('/login');
    setSending(true);
    setMessage('');
    try {
      const res = await api.post('/reservations', { tool_id: tool.id });
      setMessage('✅ Deine Reservierungsanfrage wurde gesendet.');
      setTimeout(() => navigate(`/reservations/${res.data.id}`), 900);
    } catch (err) {
      setMessage(err.response?.data?.message || 'Anfrage fehlgeschlagen.');
    } finally {
      setSending(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm(`„${tool.name}" wirklich entfernen?`)) return;
    try {
      await api.delete(`/tools/${tool.id}`);
      navigate('/my-tools');
    } catch (err) {
      setMessage(err.response?.data?.message || 'Werkzeug konnte nicht entfernt werden.');
    }
  }

  if (!tool) return <p className="p-10 text-center text-sm text-gray-400">Lädt…</p>;

  const isOwner = user && tool.owner_id === user.id;

  return (
    <div className="mx-auto max-w-5xl px-6 py-8 md:px-10">
      <p className="mb-5 text-xs text-gray-400">
        <Link to="/">Startseite</Link> › Werkzeuge › <span className="font-semibold text-gray-700">{tool.name}</span>
      </p>

      <div className="grid gap-10 md:grid-cols-2">
        <div>
          <div className="flex h-72 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-light to-white text-8xl">
            {CATEGORY_ICON[tool.category] || '🔧'}
          </div>
          <div className="mt-6">
            <h3 className="mb-2 text-sm font-bold">Beschreibung</h3>
            <p className="text-sm leading-relaxed text-gray-500">{tool.description}</p>
          </div>
        </div>

        <div>
          <h1 className="mb-2 font-display text-2xl font-extrabold">{tool.name}</h1>
          <span className={`badge ${tool.is_available ? 'badge-available' : 'badge-unavailable'}`}>
            {tool.is_available ? '✓ Verfügbar' : 'Verliehen'}
          </span>

          <div className="my-5 flex items-center justify-between rounded-2xl bg-brand-light p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-sm font-bold text-brand-dark">
                {tool.owner_name?.split(' ').map((n) => n[0]).join('').slice(0, 2)}
              </div>
              <div>
                <p className="text-sm font-bold">{tool.owner_name}</p>
                <p className="text-xs text-gray-500">Campus {tool.owner_campus}</p>
              </div>
            </div>
            {!isOwner && user && (
              <button
                onClick={() => navigate(`/messages/${tool.id}/${tool.owner_id}`)}
                className="btn-outline !px-4 !py-2 text-xs"
              >
                💬 Nachricht
              </button>
            )}
          </div>

          <div className="space-y-3 border-t border-gray-100 py-4 text-sm">
            <div className="flex items-center gap-3 text-gray-600">
              📍 <span><strong className="text-gray-900">Standort:</strong> {tool.location}</span>
            </div>
            <div className="flex items-center gap-3 text-gray-600">
              {CATEGORY_ICON[tool.category]} <span><strong className="text-gray-900">Kategorie:</strong> {CATEGORY_LABEL[tool.category]}</span>
            </div>
          </div>

          {isOwner ? (
            <div className="mt-2 rounded-2xl border border-gray-100 p-4">
              <p className="mb-3 text-sm text-gray-500">Das ist eines deiner eigenen Werkzeuge.</p>
              <div className="flex gap-3">
                <Link to="/my-tools" className="btn-outline flex-1 !py-2 text-xs">Meine Werkzeuge</Link>
                <button onClick={handleDelete} className="btn-outline flex-1 !py-2 text-xs !text-red-600 hover:!border-red-300">
                  Entfernen
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={handleReserve}
              disabled={!tool.is_available || sending}
              className="btn-primary mt-2 w-full"
            >
              {sending ? 'Wird gesendet…' : 'Reservierungsanfrage senden'}
            </button>
          )}

          {message && <p className="mt-3 text-sm font-medium text-brand-dark">{message}</p>}
        </div>
      </div>
    </div>
  );
}
