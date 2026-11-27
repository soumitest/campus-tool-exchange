import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-6 py-20 text-center">
      <p className="font-display text-5xl font-extrabold text-brand">404</p>
      <h2 className="mt-3 font-display text-xl font-extrabold">Diese Seite gibt es nicht</h2>
      <p className="mt-2 text-sm text-gray-500">Der Link ist falsch oder die Seite wurde entfernt.</p>
      <Link to="/" className="btn-primary mt-6">Zur Startseite</Link>
    </div>
  );
}
