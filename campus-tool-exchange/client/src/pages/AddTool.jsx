import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

export default function AddTool() {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({
    name: '',
    description: '',
    category: '',
    image_url: '',
    location: '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/tools/categories/list').then((res) => {
      setCategories(res.data);
      setForm((f) => ({ ...f, category: res.data[0]?.key || '' }));
    });
  }, []);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!form.name || !form.category || !form.location) {
      setError('Name, Kategorie und Standort sind erforderlich.');
      return;
    }

    setSaving(true);
    try {
      const res = await api.post('/tools', form);
      navigate(`/tools/${res.data.id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Werkzeug konnte nicht hinzugefügt werden.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-6 py-10">
      <h1 className="mb-1 font-display text-2xl font-extrabold">Werkzeug hinzufügen</h1>
      <p className="mb-6 text-sm text-gray-500">
        Trag ein Werkzeug ein, das du anderen Studierenden zum Ausleihen anbieten möchtest.
      </p>

      <form onSubmit={handleSubmit} className="card space-y-4 p-6">
        <div>
          <label className="mb-1 block text-xs font-bold text-gray-600">Name *</label>
          <input
            className="input-field"
            placeholder="z. B. Akkuschrauber Bosch"
            value={form.name}
            onChange={(e) => update('name', e.target.value)}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-gray-600">Beschreibung</label>
          <textarea
            className="input-field"
            rows={3}
            placeholder="Zustand, Zubehör, Besonderheiten…"
            value={form.description}
            onChange={(e) => update('description', e.target.value)}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-gray-600">Kategorie *</label>
          <select
            className="input-field"
            value={form.category}
            onChange={(e) => update('category', e.target.value)}
          >
            {categories.map((c) => (
              <option key={c.key} value={c.key}>
                {c.icon} {c.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-gray-600">Standort *</label>
          <input
            className="input-field"
            placeholder="z. B. Hamm, Bibliothek"
            value={form.location}
            onChange={(e) => update('location', e.target.value)}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-gray-600">Bild-URL (optional)</label>
          <input
            className="input-field"
            placeholder="https://…"
            value={form.image_url}
            onChange={(e) => update('image_url', e.target.value)}
          />
        </div>

        {error && <p className="text-sm font-medium text-red-600">{error}</p>}

        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={saving} className="btn-primary flex-1">
            {saving ? 'Wird gespeichert…' : 'Werkzeug veröffentlichen'}
          </button>
          <button type="button" onClick={() => navigate(-1)} className="btn-outline flex-1">
            Abbrechen
          </button>
        </div>
      </form>
    </div>
  );
}
