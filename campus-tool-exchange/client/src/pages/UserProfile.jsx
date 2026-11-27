// Public profile of another student: rating + reviews they received.
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/axios';
import StarRating from '../components/StarRating.jsx';
import { initials } from '../lib/format.js';

export default function UserProfile() {
  const { id } = useParams();
  const [profile, setProfile] = useState(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    setProfile(null);
    setNotFound(false);
    api.get(`/users/${id}`).then((res) => setProfile(res.data)).catch(() => setNotFound(true));
  }, [id]);

  if (notFound) {
    return (
      <div className="mx-auto max-w-md px-6 py-20 text-center">
        <h2 className="font-display text-xl font-extrabold">Profil nicht gefunden</h2>
        <Link to="/" className="btn-primary mt-6">Zur Startseite</Link>
      </div>
    );
  }
  if (!profile) return <p className="p-10 text-center text-sm text-gray-400">Lädt…</p>;

  return (
    <div className="mx-auto max-w-xl px-6 py-10">
      <div className="card p-6 text-center">
        <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-brand-light text-2xl font-bold text-brand-dark">
          {initials(profile.name)}
        </div>
        <h1 className="font-display text-xl font-extrabold">{profile.name}</h1>
        <p className="text-sm text-gray-500">{profile.study_program || 'Studiengang nicht angegeben'}</p>
        <p className="mb-5 text-xs text-gray-400">
          Campus {profile.campus} · Mitglied seit {new Date(profile.created_at).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}
        </p>

        <div className="flex items-center justify-center gap-2">
          <StarRating value={profile.rating.average} readOnly size="text-2xl" />
          <span className="text-sm font-bold">{profile.rating.count ? profile.rating.average.toFixed(1) : '–'}</span>
          <span className="text-xs text-gray-500">
            {profile.rating.count} {profile.rating.count === 1 ? 'Bewertung' : 'Bewertungen'}
          </span>
        </div>
        <p className="mt-3 text-xs text-gray-500">{profile.toolsOwned} {profile.toolsOwned === 1 ? 'Werkzeug' : 'Werkzeuge'} im Angebot</p>
      </div>

      <h2 className="mb-3 mt-8 text-sm font-bold">Bewertungen</h2>
      {profile.reviews.length === 0 ? (
        <p className="text-sm text-gray-500">Noch keine Bewertungen. Sie erscheinen nach der ersten abgeschlossenen Übergabe.</p>
      ) : (
        <ul className="space-y-3">
          {profile.reviews.map((r, i) => (
            <li key={i} className="card p-4">
              <div className="flex items-center justify-between gap-3">
                <StarRating value={r.stars} readOnly size="text-base" />
                <span className="text-[11px] text-gray-400">{new Date(r.created_at.replace(' ', 'T') + 'Z').toLocaleDateString('de-DE')}</span>
              </div>
              {r.comment && <p className="mt-2 whitespace-pre-line text-sm text-gray-700">{r.comment}</p>}
              <p className="mt-2 text-xs text-gray-400">von {r.reviewer_name} · {r.tool_name}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
