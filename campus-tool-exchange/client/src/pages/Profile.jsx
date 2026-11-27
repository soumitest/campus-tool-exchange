import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';

export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [error, setError] = useState('');

  function load() {
    api.get('/users/me').then((res) => {
      setProfile(res.data);
      setForm(res.data);
    });
  }

  useEffect(load, []);

  async function handleSave() {
    setError('');
    try {
      await api.put('/users/me', form);
      setEditing(false);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Profil konnte nicht gespeichert werden.');
    }
  }

  if (!profile) return <p className="p-10 text-center text-sm text-gray-400">Lädt…</p>;

  return (
    <div className="mx-auto max-w-md px-6 py-10">
      <div className="card p-6 text-center">
        <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-brand-light text-2xl font-bold text-brand-dark">
          {profile.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
        </div>

        {error && <div className="alert-error" role="alert">{error}</div>}

        {editing ? (
          <div className="space-y-3 text-left">
            <div>
              <label className="mb-1 block text-xs font-bold text-gray-600">Name</label>
              <input className="input-field" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-gray-600">Studiengang</label>
              <input className="input-field" value={form.study_program || ''} onChange={(e) => setForm({ ...form, study_program: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-gray-600">Campus</label>
              <select className="input-field" value={form.campus || 'Hamm'} onChange={(e) => setForm({ ...form, campus: e.target.value })}>
                <option value="Hamm">Hamm</option>
                <option value="Lippstadt">Lippstadt</option>
              </select>
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={handleSave} className="btn-primary flex-1">Speichern</button>
              <button onClick={() => setEditing(false)} className="btn-outline flex-1">Abbrechen</button>
            </div>
          </div>
        ) : (
          <>
            <h2 className="font-display text-xl font-extrabold">{profile.name}</h2>
            <p className="text-sm text-gray-500">{profile.study_program || 'Studiengang nicht angegeben'}</p>
            <p className="mb-6 text-xs text-gray-400">Campus {profile.campus} · Mitglied seit {new Date(profile.created_at).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}</p>

            <div className="mb-6 flex divide-x divide-gray-100 rounded-2xl border border-gray-100">
              <div className="flex-1 py-3">
                <p className="font-display text-lg font-extrabold">{profile.toolsOwned}</p>
                <p className="text-[10px] text-gray-400">Verliehene Werkzeuge</p>
              </div>
              <div className="flex-1 py-3">
                <p className="font-display text-lg font-extrabold">{profile.reservationsMade}</p>
                <p className="text-[10px] text-gray-400">Ausleihen</p>
              </div>
            </div>

            <button onClick={() => setEditing(true)} className="btn-outline w-full">Profil bearbeiten</button>
            <Link to={`/users/${profile.id}`} className="mt-3 inline-block text-xs font-semibold text-brand-dark underline">So sehen andere dein Profil (mit Bewertungen)</Link>
          </>
        )}
      </div>
    </div>
  );
}
