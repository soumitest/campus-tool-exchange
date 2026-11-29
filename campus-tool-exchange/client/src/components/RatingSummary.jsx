// Compact "★ 4.5 (3)" label; shows "Noch keine Bewertungen" when there are none.
export default function RatingSummary({ average, count, className = '' }) {
  if (!count) {
    return <span className={`text-xs text-gray-400 ${className}`}>Noch keine Bewertungen</span>;
  }
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold text-gray-700 ${className}`}
      aria-label={`${average} von 5 Sternen, ${count} Bewertungen`}>
      <span className="text-amber-400" aria-hidden="true">★</span>
      {Number(average).toFixed(1)} <span className="font-normal text-gray-400">({count})</span>
    </span>
  );
}
