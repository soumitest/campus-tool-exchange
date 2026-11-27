import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { WrenchIcon, MenuIcon, CloseIcon } from './Icons.jsx';
import { initials } from '../lib/format.js';

const LINKS = [
  { to: '/', label: 'Startseite', end: true },
  { to: '/tools-new', label: 'Werkzeug hinzufügen' },
  { to: '/my-tools', label: 'Meine Werkzeuge' },
  { to: '/my-reservations', label: 'Reservierungen' },
  { to: '/profile', label: 'Mein Profil' },
];

const linkClass = ({ isActive }) =>
  `transition hover:text-brand-dark ${isActive ? 'text-brand-dark' : 'text-gray-600'}`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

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
          <nav className="hidden items-center gap-6 text-sm font-semibold xl:flex" aria-label="Hauptnavigation">
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={linkClass}>{l.label}</NavLink>
            ))}
          </nav>
        )}

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <div className="hidden h-9 w-9 items-center justify-center rounded-full bg-brand-light text-xs font-bold text-brand-dark sm:flex">
                {initials(user.name)}
              </div>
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
                  {l.label}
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
