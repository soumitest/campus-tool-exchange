import { Link } from 'react-router-dom';

const CATEGORY_ICON = {
  drills: '🔨',
  screwdrivers: '🪛',
  toolboxes: '🛠',
  measuring_tools: '📏',
  power_tools: '⚡',
};

export default function ToolCard({ tool }) {
  return (
    <div className="card overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg">
      <Link to={`/tools/${tool.id}`}>
        <div className="flex h-32 items-center justify-center bg-gradient-to-br from-brand-light to-white text-5xl">
          {CATEGORY_ICON[tool.category] || '🔧'}
        </div>
      </Link>
      <div className="p-4">
        <Link to={`/tools/${tool.id}`}>
          <h3 className="mb-1 text-sm font-bold text-gray-900">{tool.name}</h3>
        </Link>
        <p className="mb-2 text-xs text-gray-400">📍 {tool.location}</p>
        <span className={`badge ${tool.is_available ? 'badge-available' : 'badge-unavailable'}`}>
          {tool.is_available ? 'Verfügbar' : 'Verliehen'}
        </span>

        <div className="mt-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <div className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-light text-[9px] font-bold text-brand-dark">
              {tool.owner_name?.split(' ').map((n) => n[0]).join('').slice(0, 2)}
            </div>
            {tool.owner_name}
          </div>
        </div>

        <Link
          to={`/tools/${tool.id}`}
          className={`btn-primary mt-3 w-full !py-2 text-xs ${!tool.is_available && 'pointer-events-none opacity-40'}`}
        >
          Reservieren
        </Link>
      </div>
    </div>
  );
}
