import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';

const CATEGORY_ICON = {
  drills: '🔨', screwdrivers: '🪛', toolboxes: '🛠', measuring_tools: '📏', power_tools: '⚡',
};

export default function MyTools() {
  const [tools, setTools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  function load() {
    setLoading(true);
    api.get('/tools/mine').then((res) => setTools(res.data)).finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function handleDelete(tool) {
    if (!window.confirm(`„${tool.name}" wirklich entfernen?`)) return;

    setError('');
    setDeletingId(tool.id);
    try {
      await api.delete(`/tools/${tool.id}`);
      setTools((prev) => prev.filter((t) => t.id !== tool.id));
    } catch (err) {
      setError(err.response?.data?.message || 'Werkzeug konnte nicht entfernt werden.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-10 md:px-10">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold">Meine Werkzeuge</h1>
          <p className="text-sm text-gray-500">Verwalte die Werkzeuge, die du anderen anbietest.</p>
        </div>
        <Link to="/tools/new" className="btn-primary !py-2 text-xs">+ Hinzufügen</Link>
      </div>

      {error && <p className="mb-4 text-sm font-medium text-red-600">{error}</p>}

      {loading ? (
        <p className="text-sm text-gray-400">Lädt…</p>
      ) : tools.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="mb-4 text-sm text-gray-400">Du hast noch keine Werkzeuge eingetragen.</p>
          <Link to="/tools/new" className="btn-primary inline-flex">Erstes Werkzeug hinzufügen</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool) => (
            <div key={tool.id} className="card overflow-hidden">
              <Link to={`/tools/${tool.id}`}>
                <div className="flex h-28 items-center justify-center bg-gradient-to-br from-brand-light to-white text-4xl">
                  {CATEGORY_ICON[tool.category] || '🔧'}
                </div>
              </Link>
              <div className="p-4">
                <Link to={`/tools/${tool.id}`}>
                  <h3 className="mb-1 text-sm font-bold text-gray-900">{tool.name}</h3>
                </Link>
                <p className="mb-2 text-xs text-gray-400">📍 {tool.location}</p>
                <span className={`badge ${tool.is_available ? 'badge-available' : 'badge-unavailable'}`}>
                  {tool.is_available ? 'Verfügbar' : 'Verliehen'}
                </span>

                <button
                  onClick={() => handleDelete(tool)}
                  disabled={deletingId === tool.id}
                  className="btn-outline mt-3 w-full !py-2 text-xs !text-red-600 hover:!border-red-300"
                >
                  {deletingId === tool.id ? 'Wird entfernt…' : 'Entfernen'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
