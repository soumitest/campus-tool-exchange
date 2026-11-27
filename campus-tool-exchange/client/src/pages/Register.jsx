import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext.jsx';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', study_program: '', campus: 'Hamm' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { setUser } = useAuth();
  const navigate = useNavigate();

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/register', form);
      localStorage.setItem('cte_token', res.data.token);
      setUser(res.data.user);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Registrierung fehlgeschlagen.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-sm px-6 py-14">
      <h2 className="mb-1 font-display text-2xl font-extrabold">Konto erstellen</h2>
      <p className="mb-6 text-sm text-gray-500">Registrierung nur mit @stud.hshl.de-E-Mail möglich.</p>

      {error && <div className="alert-error" role="alert">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-bold text-gray-600">Name</label>
          <input required className="input-field" value={form.name} onChange={(e) => update('name', e.target.value)} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-gray-600">HSHL-E-Mail</label>
          <input required type="email" placeholder="vorname.nachname@stud.hshl.de" className="input-field" value={form.email} onChange={(e) => update('email', e.target.value)} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-gray-600">Passwort</label>
          <input required type="password" minLength={8} autoComplete="new-password" className="input-field" value={form.password} onChange={(e) => update('password', e.target.value)} />
          <p className="mt-1 text-[11px] text-gray-400">Mindestens 8 Zeichen.</p>
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-gray-600">Studiengang</label>
          <input className="input-field" value={form.study_program} onChange={(e) => update('study_program', e.target.value)} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-gray-600">Campus</label>
          <select className="input-field" value={form.campus} onChange={(e) => update('campus', e.target.value)}>
            <option value="Hamm">Hamm</option>
            <option value="Lippstadt">Lippstadt</option>
          </select>
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? 'Wird erstellt…' : 'Registrieren'}
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-gray-400">
        Bereits ein Konto? <Link to="/login" className="font-semibold text-brand-dark">Anmelden</Link>
      </p>
    </div>
  );
}
