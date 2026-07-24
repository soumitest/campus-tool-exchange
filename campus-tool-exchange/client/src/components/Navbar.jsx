import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../api/axios';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [pendingCount, setPendingCount] = useState(0);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  useEffect(() => {
    if (!user) return;
    function loadPending() {
      api.get('/reservations/incoming')
        .then((res) => setPendingCount(res.data.filter((r) => r.status === 'pending').length))
        .catch(() => {});
    }
    loadPending();
    const interval = setInterval(loadPending, 8000);
    return () => clearInterval(interval);
  }, [user]);

  return (
    <header className="flex items-center justify-between border-b border-gray-100 px-6 py-4 md:px-10">
      <Link to="/" className="flex items-center gap-2 font-display text-lg font-extrabold">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white">🔧</span>
        <span>
          Campus Tool Exchange
          <span className="block text-[10px] font-semibold tracking-widest text-gray-400">HSHL</span>
        </span>
      </Link>

      {user && (
        <nav className="hidden items-center gap-8 text-sm font-semibold text-gray-600 md:flex">
          <Link to="/" className="hover:text-brand-dark">Startseite</Link>
          <Link to="/my-tools" className="hover:text-brand-dark">Meine Werkzeuge</Link>
          <Link to="/my-reservations" className="hover:text-brand-dark">Meine Reservierungen</Link>
          <Link to="/incoming-reservations" className="relative hover:text-brand-dark">
            Erhaltene Anfragen
            {pendingCount > 0 && (
              <span className="absolute -right-4 -top-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand px-1 text-[9px] font-bold text-white">
                {pendingCount}
              </span>
            )}
          </Link>
          <Link to="/messages" className="hover:text-brand-dark">Nachrichten</Link>
          <Link to="/profile" className="hover:text-brand-dark">Mein Profil</Link>
        </nav>
      )}

      <div className="flex items-center gap-3">
        {user ? (
          <>
            <Link to="/tools/new" className="btn-primary hidden !px-4 !py-2 text-xs sm:inline-flex">+ Werkzeug</Link>
            <span className="hidden text-sm font-semibold text-gray-500 sm:inline">{user.name}</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-light text-xs font-bold text-brand-dark">
              {user.name?.split(' ').map((n) => n[0]).join('').slice(0, 2)}
            </div>
            <button onClick={handleLogout} className="btn-outline !px-4 !py-2 text-xs">Abmelden</button>
          </>
        ) : (
          <Link to="/login" className="btn-primary !px-5 !py-2 text-xs">Anmelden</Link>
        )}
      </div>
    </header>
  );
}