import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

export default function AddTool() {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ name: '', description: '', category: '', location: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [photo, setPhoto] = useState('');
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
      const res = await api.post('/tools', { ...form, image_url: photo || null });
      navigate(`/tools/${res.data.id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Werkzeug konnte nicht gespeichert werden.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-6 py-10">
      <h2 className="mb-1 font-display text-2xl font-extrabold">Werkzeug hinzufügen</h2>
      <p className="mb-6 text-sm text-gray-500">Biete ein Werkzeug zum Verleihen an.</p>

      {error && <div className="alert-error" role="alert">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-bold text-gray-600">Name</label>
          <input required maxLength={80} className="input-field" value={form.name} onChange={(e) => update('name', e.target.value)} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-gray-600">Beschreibung</label>
          <textarea rows={3} maxLength={1000} className="input-field" value={form.description} onChange={(e) => update('description', e.target.value)} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-gray-600">Kategorie</label>
          <select className="input-field" value={form.category} onChange={(e) => update('category', e.target.value)}>
            {categories.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-gray-600">Standort</label>
          <input required maxLength={80} placeholder="z. B. Hamm, Bibliothek" className="input-field" value={form.location} onChange={(e) => update('location', e.target.value)} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-gray-600">Foto (optional)</label>
          <input type="file" accept="image/*" onChange={handlePhoto} className="block w-full text-sm text-gray-500 file:mr-3 file:rounded-full file:border-0 file:bg-brand-light file:px-4 file:py-2 file:text-xs file:font-bold file:text-brand-dark" />
          {photo && <img src={photo} alt="Vorschau" className="mt-3 h-40 w-full rounded-xl object-cover" />}
        </div>
        <button disabled={loading} className="btn-primary w-full">{loading ? 'Speichert…' : 'Werkzeug speichern'}</button>
      </form>
    </div>
  );
}
