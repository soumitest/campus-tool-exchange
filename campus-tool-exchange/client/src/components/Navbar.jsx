import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../api/axios';
import { WrenchIcon, MenuIcon, CloseIcon } from './Icons.jsx';
import Avatar from './Avatar.jsx';

const LINKS = [
  { to: '/', label: 'Startseite', end: true },
  { to: '/tools-new', label: 'Werkzeug hinzufügen' },
  { to: '/my-tools', label: 'Meine Werkzeuge' },
  { to: '/my-reservations', label: 'Reservierungen' },
  { to: '/messages', label: 'Nachrichten', badge: true },
  { to: '/profile', label: 'Mein Profil' },
];

const linkClass = ({ isActive }) =>
  `transition hover:text-brand-dark ${isActive ? 'text-brand-dark' : 'text-gray-600'}`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  // Unread-message counter for the "Nachrichten" link (simple polling).
  useEffect(() => {
    if (!user) { setUnread(0); return undefined; }
    let alive = true;
    const load = () => api.get('/messages/unread-count')
      .then((res) => { if (alive) setUnread(res.data.count); })
      .catch(() => {});
    load();
    const timer = setInterval(() => { if (!document.hidden) load(); }, 6000);
    return () => { alive = false; clearInterval(timer); };
  }, [user]);

  const Badge = () => (unread > 0 ? (
    <span className="ml-1.5 rounded-full bg-brand px-1.5 py-0.5 text-[10px] font-bold text-white" aria-label={`${unread} ungelesene Nachrichten`}>
      {unread > 99 ? '99+' : unread}
    </span>
  ) : null);

  function handleLogout() {
    setOpen(false);
    logout();
    navigate('/login');
  }

  return (
    <header className="relative border-b border-gray-100">
      <div className="flex items-center justify-between px-6 py-4 md:px-10">
        <Link to="/" className="flex items-center gap-2 font-display text-lg font-extrabold">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white">
            <WrenchIcon width={20} height={20} />
          </span>
          <span className="leading-tight">
            Campus Tool Exchange
            <span className="block text-[10px] font-semibold tracking-widest text-gray-400">HSHL</span>
          </span>
        </Link>

        {user && (
          <nav className="hidden items-center gap-5 text-sm font-semibold xl:flex" aria-label="Hauptnavigation">
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={linkClass}>{l.label}{l.badge && <Badge />}</NavLink>
            ))}
          </nav>
        )}

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <Link to="/profile" aria-label="Mein Profil" className="hidden sm:block">
                <Avatar userId={user.id} name={user.name} hasAvatar={user.has_avatar} rev={user.avatar_rev} />
              </Link>
              <button onClick={handleLogout} className="btn-outline hidden !px-4 !py-2 text-xs sm:inline-flex">Abmelden</button>
              <button
                className="rounded-lg p-2 text-gray-700 hover:bg-gray-50 xl:hidden"
                onClick={() => setOpen((o) => !o)}
                aria-label={open ? 'Menü schließen' : 'Menü öffnen'}
                aria-expanded={open}
              >
                {open ? <CloseIcon width={22} height={22} /> : <MenuIcon width={22} height={22} />}
              </button>
            </>
          ) : (
            <Link to="/login" className="btn-primary !px-5 !py-2 text-xs">Anmelden</Link>
          )}
        </div>
      </div>

      {user && open && (
        <nav className="absolute left-0 right-0 top-full z-20 border-b border-gray-100 bg-white px-6 pb-4 shadow-soft xl:hidden" aria-label="Mobile Navigation">
          <ul className="space-y-1 text-sm font-semibold">
            {LINKS.map((l) => (
              <li key={l.to}>
                <NavLink to={l.to} end={l.end} onClick={() => setOpen(false)} className={({ isActive }) =>
                  `block rounded-xl px-3 py-3 ${isActive ? 'bg-brand-light text-brand-dark' : 'text-gray-700'}`}>
                  {l.label}{l.badge && <Badge />}
                </NavLink>
              </li>
            ))}
            <li>
              <button onClick={handleLogout} className="block w-full rounded-xl px-3 py-3 text-left text-gray-700">
                Abmelden ({user.name})
              </button>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
