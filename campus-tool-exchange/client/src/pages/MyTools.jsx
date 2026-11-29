import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import ToolImage from '../components/ToolImage.jsx';
import { CATEGORY_LABEL } from '../lib/format.js';

export default function MyTools() {
  const [tools, setTools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  function load() {
    api.get('/tools/mine')
      .then((res) => setTools(res.data))
      .catch(() => setError('Deine Werkzeuge konnten nicht geladen werden.'))
      .finally(() => setLoading(false));
  }
  useEffect(load, []);

  async function remove(tool) {
    if (!window.confirm(`„${tool.name}“ wirklich löschen?`)) return;
    setError('');
    try {
      await api.delete(`/tools/${tool.id}`);
      setTools((t) => t.filter((x) => x.id !== tool.id));
    } catch (err) {
      setError(err.response?.data?.message || 'Löschen fehlgeschlagen.');
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-extrabold">Meine Werkzeuge</h1>
        <Link to="/tools-new" className="btn-primary !py-2 text-xs">Werkzeug hinzufügen</Link>
      </div>

      {error && <div className="alert-error" role="alert">{error}</div>}

      {loading ? (
        <p className="text-sm text-gray-400">Lädt…</p>
      ) : tools.length === 0 ? (
        <div className="card p-8 text-center">
          <h2 className="font-display text-base font-extrabold">Du verleihst noch nichts</h2>
          <p className="mt-1 text-sm text-gray-500">Biete dein erstes Werkzeug an, damit andere Studierende es ausleihen können.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {tools.map((t) => (
            <div key={t.id} className="card flex items-center gap-4 p-4">
              <Link to={`/tools/${t.id}`} className="shrink-0">
                <ToolImage toolId={t.id} category={t.category} hasImage={t.has_image} alt={t.name} className="h-16 w-16 rounded-xl" />
              </Link>
              <div className="min-w-0 flex-1">
                <Link to={`/tools/${t.id}`} className="block truncate text-sm font-bold hover:text-brand-dark">{t.name}</Link>
                <p className="truncate text-xs text-gray-500">{CATEGORY_LABEL[t.category]} · {t.location}</p>
                <span className={`badge mt-1 ${t.is_available ? 'badge-available' : 'badge-unavailable'}`}>
                  {t.is_available ? 'Verfügbar' : 'Verliehen'}
                </span>
              </div>
              <Link to={`/tools/${t.id}/edit`} className="btn-outline !px-4 !py-2 text-xs">Bearbeiten</Link>
              <button onClick={() => remove(t)} disabled={!t.is_available} className="btn-danger !px-4 !py-2 text-xs"
                title={t.is_available ? '' : 'Gerade verliehen'}>
                Löschen
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
