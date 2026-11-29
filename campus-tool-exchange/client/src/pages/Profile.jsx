import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext.jsx';
import Avatar from '../components/Avatar.jsx';

// Crop the picture to a centered square, scale it to 256 px and compress it (a few KB).
function toSquareAvatar(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      canvas.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 256, 256);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('read')); };
    img.src = url;
  });
}

export default function Profile() {
  const { setUser, logout } = useAuth();
  const navigate = useNavigate();
  const fileRef = useRef(null);

  const [profile, setProfile] = useState(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const [rev, setRev] = useState(0);

  const [deleting, setDeleting] = useState(false);
  const [password, setPassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);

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
      const res = await api.put('/users/me', form);
      setUser((u) => ({ ...u, name: res.data.name }));
      setEditing(false);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Profil konnte nicht gespeichert werden.');
    }
  }

  async function handlePhoto(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setNotice('');
    if (!file.type.startsWith('image/')) {
      setError('Bitte wähle eine Bilddatei aus.');
      return;
    }
    setPhotoBusy(true);
    try {
      const image = await toSquareAvatar(file);
      await api.put('/users/me/avatar', { image });
      const now = Date.now();
      setRev(now);
      setUser((u) => ({ ...u, has_avatar: 1, avatar_rev: now }));
      setProfile((p) => ({ ...p, has_avatar: 1 }));
      setNotice('Profilfoto gespeichert.');
    } catch (err) {
      setError(err.response?.data?.message || 'Das Foto konnte nicht gespeichert werden.');
    } finally {
      setPhotoBusy(false);
    }
  }

  async function removePhoto() {
    setError('');
    setNotice('');
    setPhotoBusy(true);
    try {
      await api.delete('/users/me/avatar');
      setUser((u) => ({ ...u, has_avatar: 0 }));
      setProfile((p) => ({ ...p, has_avatar: 0 }));
      setNotice('Profilfoto entfernt.');
    } catch {
      setError('Das Foto konnte nicht entfernt werden.');
    } finally {
      setPhotoBusy(false);
    }
  }

  async function deleteAccount(e) {
    e.preventDefault();
    setDeleteError('');
    setDeleteBusy(true);
    try {
      await api.delete('/users/me', { data: { password } });
      logout();
      navigate('/login', { state: { deleted: true } });
    } catch (err) {
      setDeleteError(err.response?.data?.message || 'Das Konto konnte nicht gelöscht werden.');
    } finally {
      setDeleteBusy(false);
    }
  }

  if (!profile) return <p className="p-10 text-center text-sm text-gray-400">Lädt…</p>;

  return (
    <div className="mx-auto max-w-md px-6 py-10">
      <div className="card p-6 text-center">
        <Avatar userId={profile.id} name={profile.name} hasAvatar={profile.has_avatar} rev={rev}
          alt={`Profilfoto von ${profile.name}`} className="mx-auto mb-3 h-24 w-24 text-3xl" />

        <input ref={fileRef} type="file" accept="image/*" onChange={handlePhoto} className="hidden" aria-label="Profilfoto auswählen" />
        <div className="mb-4 flex justify-center gap-3 text-xs font-semibold">
          <button onClick={() => fileRef.current?.click()} disabled={photoBusy} className="text-brand-dark underline disabled:opacity-50">
            {photoBusy ? 'Wird gespeichert…' : profile.has_avatar ? 'Foto ändern' : 'Foto hinzufügen'}
          </button>
          {profile.has_avatar ? (
            <button onClick={removePhoto} disabled={photoBusy} className="text-red-600 underline disabled:opacity-50">Foto entfernen</button>
          ) : null}
        </div>

        {error && <div className="alert-error" role="alert">{error}</div>}
        {notice && <div className="alert-ok" role="status">{notice}</div>}

        {editing ? (
          <div className="space-y-3 text-left">
            <div>
              <label htmlFor="pf-name" className="mb-1 block text-xs font-bold text-gray-600">Name</label>
              <input id="pf-name" maxLength={80} className="input-field" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label htmlFor="pf-sp" className="mb-1 block text-xs font-bold text-gray-600">Studiengang</label>
              <input id="pf-sp" maxLength={80} className="input-field" value={form.study_program || ''} onChange={(e) => setForm({ ...form, study_program: e.target.value })} />
            </div>
            <div>
              <label htmlFor="pf-campus" className="mb-1 block text-xs font-bold text-gray-600">Campus</label>
              <select id="pf-campus" className="input-field" value={form.campus || 'Hamm'} onChange={(e) => setForm({ ...form, campus: e.target.value })}>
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
            <h1 className="font-display text-xl font-extrabold">{profile.name}</h1>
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

      {/* Danger zone */}
      <section className="mt-8 rounded-2xl border border-red-100 p-5" aria-label="Konto löschen">
        <h2 className="text-sm font-bold text-red-700">Konto löschen</h2>
        {!deleting ? (
          <>
            <p className="mt-1 text-xs text-gray-500">Löscht dein Konto und alle deine Daten endgültig.</p>
            <button onClick={() => setDeleting(true)} className="btn-danger mt-3 !py-2 text-xs">Konto löschen …</button>
          </>
        ) : (
          <form onSubmit={deleteAccount} className="mt-2 space-y-3">
            <p className="text-xs text-gray-600">
              Dabei werden <strong>endgültig</strong> gelöscht: dein Profil und Foto, deine Werkzeuge, Reservierungen, Nachrichten und
              Bewertungen (auch die, die du erhalten oder abgegeben hast). Das kann nicht rückgängig gemacht werden.
              Während einer laufenden Ausleihe ist das Löschen nicht möglich.
            </p>
            <div>
              <label htmlFor="del-pw" className="mb-1 block text-xs font-bold text-gray-600">Zur Bestätigung dein Passwort</label>
              <input id="del-pw" type="password" required autoComplete="current-password" className="input-field" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            {deleteError && <div className="alert-error" role="alert">{deleteError}</div>}
            <div className="flex gap-3">
              <button type="button" onClick={() => { setDeleting(false); setPassword(''); setDeleteError(''); }} className="btn-outline flex-1 !py-2 text-xs">Abbrechen</button>
              <button type="submit" disabled={deleteBusy || !password} className="btn-danger flex-1 !py-2 text-xs">
                {deleteBusy ? 'Wird gelöscht…' : 'Endgültig löschen'}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
