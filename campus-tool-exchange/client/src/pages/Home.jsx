import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import CategoryChip from '../components/CategoryChip.jsx';
import ToolCard from '../components/ToolCard.jsx';
import AppRating from '../components/AppRating.jsx';
import { ShieldIcon, SearchIcon } from '../components/Icons.jsx';

export default function Home() {
  const [tools, setTools] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [activeCategory, setActiveCategory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/tools/categories/list').then((res) => setCategories(res.data)).catch(() => {});
  }, []);

  // Wait a moment after typing before asking the server.
  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setLoading(true);
    setError('');
    const params = {};
    if (debounced) params.search = debounced;
    if (activeCategory) params.category = activeCategory;

    api
      .get('/tools', { params })
      .then((res) => setTools(res.data))
      .catch(() => setError('Die Werkzeuge konnten nicht geladen werden. Bitte versuche es erneut.'))
      .finally(() => setLoading(false));
  }, [debounced, activeCategory]);

  const filtering = Boolean(debounced || activeCategory);

  return (
    <div>
      {/* Hero + search */}
      <section className="bg-gradient-to-b from-brand-light to-white px-6 py-14 text-center md:px-10">
        <span className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold text-brand-dark shadow-sm">
          <ShieldIcon width={14} height={14} /> Ausschließlich für Studierende der HSHL
        </span>
        <h1 className="mb-2 font-display text-3xl font-extrabold md:text-4xl">Welches Werkzeug suchst du?</h1>
        <p className="mb-6 text-sm text-gray-500">Leihe Werkzeuge direkt von Kommilitonen — an den Campus Hamm und Lippstadt.</p>

        <form
          role="search"
          onSubmit={(e) => { e.preventDefault(); setDebounced(search.trim()); }}
          className="mx-auto flex max-w-xl items-center gap-2 rounded-full border border-gray-100 bg-white p-2 shadow-soft"
        >
          <SearchIcon className="ml-3 shrink-0 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="z. B. Akkuschrauber, Bohrhammer, Stichsäge …"
            aria-label="Werkzeug suchen"
            className="min-w-0 flex-1 rounded-full border-none px-2 py-2 text-sm outline-none"
          />
          <button className="btn-primary !py-2">Suchen</button>
        </form>
      </section>

      {/* Categories */}
      <section className="px-6 py-6 md:px-10">
        <h2 className="mb-3 text-sm font-bold">Kategorien</h2>
        <div className="flex gap-3 overflow-x-auto pb-2">
          <CategoryChip label="Alle" active={!activeCategory} onClick={() => setActiveCategory(null)} />
          {categories.map((c) => (
            <CategoryChip
              key={c.key}
              categoryKey={c.key}
              label={c.label}
              active={activeCategory === c.key}
              onClick={() => setActiveCategory(c.key)}
            />
          ))}
        </div>
      </section>

      {/* Tool grid */}
      <section className="px-6 py-4 md:px-10">
        <h2 className="mb-4 text-sm font-bold">
          Werkzeuge <span className="font-normal text-gray-400">· {tools.length} {tools.length === 1 ? 'Ergebnis' : 'Ergebnisse'}</span>
        </h2>

        {error ? (
          <div className="alert-error">{error}</div>
        ) : loading ? (
          <p className="text-sm text-gray-400">Lädt Werkzeuge…</p>
        ) : tools.length === 0 ? (
          <div className="card mx-auto max-w-md p-8 text-center">
            <h3 className="font-display text-base font-extrabold">
              {filtering ? 'Keine passenden Werkzeuge' : 'Noch keine Werkzeuge'}
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              {filtering
                ? 'Versuche einen anderen Suchbegriff oder eine andere Kategorie.'
                : 'Sei die erste Person und biete ein Werkzeug zum Verleihen an.'}
            </p>
            {!filtering && <Link to="/tools-new" className="btn-primary mt-5">Werkzeug hinzufügen</Link>}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {tools.map((tool) => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </div>
        )}
      </section>

      {/* App rating */}
      <section className="px-6 py-10 md:px-10">
        <AppRating />
      </section>
    </div>
  );
}
