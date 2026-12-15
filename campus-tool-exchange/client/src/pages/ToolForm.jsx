// One form for both "add a tool" (/tools-new) and "edit my tool" (/tools/:id/edit).
import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext.jsx';
import ToolImage from '../components/ToolImage.jsx';

export default function ToolForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const { user } = useAuth();
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ name: '', description: '', category: '', location: '', value_eur: '', deposit_eur: '' });
  const [current, setCurrent] = useState(null);   // the tool being edited
  const [photo, setPhoto] = useState(null);       // null = unchanged, '' = remove, data URL = new photo
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(!editing);

  useEffect(() => {
    api.get('/tools/categories/list').then((res) => {
      setCategories(res.data);
      if (!editing) setForm((f) => ({ ...f, category: res.data[0]?.key || '' }));
    });
  }, [editing]);

  useEffect(() => {
    if (!editing) return;
    api.get(`/tools/${id}`)
      .then((res) => {
        const t = res.data;
        setCurrent(t);
        setForm({
          name: t.name, description: t.description || '', category: t.category, location: t.location,
          value_eur: t.value_eur ?? '', deposit_eur: t.deposit_eur ?? '',
        });
      })
      .catch(() => setError('Werkzeug nicht gefunden.'))
      .finally(() => setReady(true));
  }, [editing, id]);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  // Resize the chosen photo to max 800px and compress to JPEG (keeps it small)
  function handlePhoto(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Bitte wähle eine Bilddatei aus.');
      return;
    }
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, 800 / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      setPhoto(canvas.toDataURL('image/jpeg', 0.8));
      URL.revokeObjectURL(url);
      setError('');
    };
    img.onerror = () => setError('Das Bild konnte nicht gelesen werden.');
    img.src = url;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const body = { ...form };
      if (photo) body.image_url = photo;
      if (photo === '') body.remove_image = true;
      const res = editing ? await api.put(`/tools/${id}`, body) : await api.post('/tools', body);
      navigate(`/tools/${res.data.id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Werkzeug konnte nicht gespeichert werden.');
    } finally {
      setLoading(false);
    }
  }

  if (!ready) return <p className="p-10 text-center text-sm text-gray-400">Lädt…</p>;
  if (editing && (!current || current.owner_id !== user?.id)) {
    return (
      <div className="mx-auto max-w-md px-6 py-20 text-center">
        <h2 className="font-display text-xl font-extrabold">Bearbeiten nicht möglich</h2>
        <p className="mt-2 text-sm text-gray-500">Du kannst nur deine eigenen Werkzeuge bearbeiten.</p>
        <Link to="/" className="btn-primary mt-6">Zur Startseite</Link>
      </div>
    );
  }

  const showCurrentPhoto = editing && photo === null && current?.has_image;

  return (
    <div className="mx-auto max-w-md px-6 py-10">
      <h1 className="mb-1 font-display text-2xl font-extrabold">{editing ? 'Werkzeug bearbeiten' : 'Werkzeug hinzufügen'}</h1>
      <p className="mb-6 text-sm text-gray-500">
        {editing ? 'Ändere die Angaben zu deinem Werkzeug.' : 'Biete ein Werkzeug zum Verleihen an.'}
      </p>

      {error && <div className="alert-error" role="alert">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="tf-name" className="mb-1 block text-xs font-bold text-gray-600">Name</label>
          <input id="tf-name" required maxLength={80} className="input-field" value={form.name} onChange={(e) => update('name', e.target.value)} />
        </div>
        <div>
          <label htmlFor="tf-desc" className="mb-1 block text-xs font-bold text-gray-600">Beschreibung</label>
          <textarea id="tf-desc" rows={3} maxLength={1000} className="input-field" value={form.description} onChange={(e) => update('description', e.target.value)} />
        </div>
        <div>
          <label htmlFor="tf-cat" className="mb-1 block text-xs font-bold text-gray-600">Kategorie</label>
          <select id="tf-cat" className="input-field" value={form.category} onChange={(e) => update('category', e.target.value)}>
            {categories.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="tf-loc" className="mb-1 block text-xs font-bold text-gray-600">Standort</label>
          <input id="tf-loc" required maxLength={80} placeholder="z. B. Hamm, Bibliothek" className="input-field" value={form.location} onChange={(e) => update('location', e.target.value)} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="tf-value" className="mb-1 block text-xs font-bold text-gray-600">Werkzeugwert in €</label>
            <input id="tf-value" type="number" min={0} max={10000} step={1} inputMode="numeric" className="input-field" value={form.value_eur} onChange={(e) => update('value_eur', e.target.value)} />
          </div>
          <div>
            <label htmlFor="tf-deposit" className="mb-1 block text-xs font-bold text-gray-600">Kaution in €</label>
            <input id="tf-deposit" type="number" min={0} max={10000} step={1} inputMode="numeric" className="input-field" value={form.deposit_eur} onChange={(e) => update('deposit_eur', e.target.value)} />
          </div>
          <p className="col-span-2 -mt-1 text-[11px] text-gray-400">Die Kaution vereinbart ihr direkt bei der Übergabe. Die App wickelt keine Zahlungen ab.</p>
        </div>

        <div>
          <label htmlFor="tf-photo" className="mb-1 block text-xs font-bold text-gray-600">Foto</label>
          {showCurrentPhoto && (
            <ToolImage toolId={current.id} category={current.category} hasImage alt={current.name} className="mb-3 h-40 w-full rounded-xl" />
          )}
          {photo && <img src={photo} alt="Vorschau" className="mb-3 h-40 w-full rounded-xl object-cover" />}
          <label className="inline-flex cursor-pointer items-center gap-3">
            <span className="rounded-full bg-brand-light px-4 py-2 text-xs font-bold text-brand-dark">Datei auswählen</span>
            <span className="text-sm text-gray-500">{photo ? 'Foto ausgewählt' : 'Keine Datei ausgewählt'}</span>
            <input id="tf-photo" type="file" accept="image/*" onChange={handlePhoto} className="hidden" />
          </label>
          {editing && (showCurrentPhoto || photo) && (
            <button type="button" onClick={() => setPhoto('')} className="mt-2 block text-xs font-semibold text-red-600 underline">Foto entfernen</button>
          )}
          {editing && photo === '' && <p className="mt-2 text-xs text-gray-500">Das Foto wird beim Speichern entfernt.</p>}
        </div>

        <div className="flex gap-3">
          {editing && <Link to={`/tools/${id}`} className="btn-outline flex-1">Abbrechen</Link>}
          <button disabled={loading} className="btn-primary flex-1">
            {loading ? 'Speichert…' : editing ? 'Änderungen speichern' : 'Werkzeug speichern'}
          </button>
        </div>
      </form>
    </div>
  );
}
