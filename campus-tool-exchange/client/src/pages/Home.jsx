import { useEffect, useState } from 'react';
import api from '../api/axios';
import CategoryChip from '../components/CategoryChip.jsx';
import ToolCard from '../components/ToolCard.jsx';

export default function Home() {
  const [tools, setTools] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/tools/categories/list').then((res) => setCategories(res.data));
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = {};
    if (search) params.search = search;
    if (activeCategory) params.category = activeCategory;

    api
      .get('/tools', { params })
      .then((res) => setTools(res.data))
      .finally(() => setLoading(false));
  }, [search, activeCategory]);

  return (
    <div>
      {/* Hero + search */}
      <section className="bg-gradient-to-b from-brand-light to-white px-6 py-14 text-center md:px-10">
        <span className="mb-4 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-bold text-brand-dark shadow-sm">
          🛡 Ausschließlich für Studierende der HSHL
        </span>
        <h1 className="mb-2 font-display text-3xl font-extrabold md:text-4xl">Welches Werkzeug suchst du?</h1>
        <p className="mb-6 text-sm text-gray-500">Leihe Werkzeuge direkt von Kommilitonen — an den Campus Hamm und Lippstadt.</p>

        <div className="mx-auto flex max-w-xl items-center gap-2 rounded-full border border-gray-100 bg-white p-2 shadow-soft">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="z. B. Akkuschrauber, Bohrhammer, Stichsäge …"
            className="flex-1 rounded-full border-none px-4 py-2 text-sm outline-none"
          />
          <button className="btn-primary !py-2">Suchen</button>
        </div>
      </section>

      {/* Categories */}
      <section className="px-6 py-6 md:px-10">
        <h3 className="mb-3 text-sm font-bold">Kategorien</h3>
        <div className="flex gap-3 overflow-x-auto pb-2">
          <CategoryChip icon="✨" label="Alle" active={!activeCategory} onClick={() => setActiveCategory(null)} />
          {categories.map((c) => (
            <CategoryChip
              key={c.key}
              icon={c.icon}
              label={c.label}
              active={activeCategory === c.key}
              onClick={() => setActiveCategory(c.key)}
            />
          ))}
        </div>
      </section>

      {/* Tool grid */}
      <section className="px-6 py-4 md:px-10">
        <h3 className="mb-4 text-sm font-bold">
          Verfügbare Werkzeuge <span className="font-normal text-gray-400">· {tools.length} Ergebnisse</span>
        </h3>

        {loading ? (
          <p className="text-sm text-gray-400">Lädt Werkzeuge…</p>
        ) : tools.length === 0 ? (
          <p className="text-sm text-gray-400">Keine Werkzeuge gefunden. Versuche eine andere Suche.</p>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {tools.map((tool) => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
