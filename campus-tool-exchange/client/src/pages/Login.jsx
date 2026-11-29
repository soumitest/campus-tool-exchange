import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { WrenchIcon, ShieldIcon } from '../components/Icons.jsx';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Anmeldung fehlgeschlagen.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-[calc(100vh-73px)] md:grid-cols-2">
      {/* Left brand panel */}
      <div className="hidden flex-col justify-between bg-gradient-to-br from-brand-dark via-brand to-green-500 p-12 text-white md:flex">
        <div className="flex items-center gap-2 font-display text-lg font-extrabold">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15"><WrenchIcon width={20} height={20} /></span>
          Campus Tool Exchange
        </div>
        <div>
          <h1 className="mb-4 font-display text-4xl font-extrabold leading-tight">
            Werkzeuge teilen.<br />Gemeinsam mehr<br />erreichen.
          </h1>
          <p className="max-w-sm text-sm text-white/85">
            Leihe Werkzeuge von anderen Studierenden der HSHL oder verleihe deine eigenen. Einfach. Sicher. Nachhaltig.
          </p>
        </div>
        <p className="text-xs text-white/70">Hochschule Hamm-Lippstadt</p>
      </div>

      {/* Right form panel */}
      <div className="flex items-center justify-center p-8">
        <div className="w-full max-w-sm">
          <span className="mb-5 inline-flex items-center gap-1.5 rounded-full bg-brand-light px-3 py-1 text-xs font-bold text-brand-dark">
            <ShieldIcon width={14} height={14} /> Nur für HSHL-Studierende
          </span>
          <h2 className="mb-1 font-display text-2xl font-extrabold">Login mit HSHL-E-Mail</h2>
          <p className="mb-6 text-sm text-gray-500">Melde dich mit deiner offiziellen Hochschul-E-Mail an.</p>

          {location.state?.deleted && <div className="alert-ok" role="status">Dein Konto wurde gelöscht. Alle deine Daten wurden entfernt.</div>}

          {error && (
            <div className="alert-error" role="alert">{error}</div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-gray-600">E-Mail</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="vorname.nachname@stud.hshl.de"
                autoComplete="email"
                className="input-field"
              />
              <p className="mt-1 text-[11px] text-gray-400">
                Nur E-Mail-Adressen der Domain @stud.hshl.de werden akzeptiert.
              </p>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-gray-600">Passwort</label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field"
              />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Anmeldung läuft…' : 'Anmelden'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-gray-400">
            Noch kein Konto?{' '}
            <Link to="/register" className="font-semibold text-brand-dark">
              Jetzt registrieren
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
