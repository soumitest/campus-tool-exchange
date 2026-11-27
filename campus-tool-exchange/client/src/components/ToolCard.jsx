import { Link } from 'react-router-dom';
import ToolImage from './ToolImage.jsx';
import { PinIcon } from './Icons.jsx';
import RatingSummary from './RatingSummary.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { initials } from '../lib/format.js';

export default function ToolCard({ tool }) {
  const { user } = useAuth();
  const isOwn = user?.id === tool.owner_id;
  const canReserve = tool.is_available && !isOwn;

  return (
    <div className="card overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg">
      <Link to={`/tools/${tool.id}`} aria-label={tool.name}>
        <ToolImage toolId={tool.id} category={tool.category} hasImage={tool.has_image} alt={tool.name} className="h-36" />
      </Link>
      <div className="p-4">
        <Link to={`/tools/${tool.id}`}>
          <h3 className="mb-1 truncate text-sm font-bold text-gray-900">{tool.name}</h3>
        </Link>
        <p className="mb-2 flex items-center gap-1 text-xs text-gray-500">
          <PinIcon width={14} height={14} /> {tool.location}
        </p>
        <div className="flex flex-wrap gap-2">
          <span className={`badge ${tool.is_available ? 'badge-available' : 'badge-unavailable'}`}>
            {tool.is_available ? 'Verfügbar' : 'Verliehen'}
          </span>
          {isOwn && <span className="badge bg-gray-100 text-gray-600">Dein Werkzeug</span>}
        </div>

        <div className="mt-3 flex items-center gap-2 text-xs text-gray-500">
          <div className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-light text-[9px] font-bold text-brand-dark">
            {initials(tool.owner_name)}
          </div>
          <span className="truncate">{tool.owner_name}</span>
          {tool.owner_review_count > 0 && <RatingSummary average={tool.owner_rating} count={tool.owner_review_count} className="ml-auto" />}
        </div>

        <Link to={`/tools/${tool.id}`} className="btn-primary mt-3 w-full !py-2 text-xs">
          {canReserve ? 'Reservieren' : 'Ansehen'}
        </Link>
      </div>
    </div>
  );
}
