import { useState } from 'react';

// Reusable 1-5 star widget. readOnly=true just displays a value.
export default function StarRating({ value = 0, onChange, readOnly = false, size = 'text-3xl' }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;

  return (
    <div className="inline-flex" role={readOnly ? 'img' : 'group'} aria-label={`${value} von 5 Sternen`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={readOnly}
          aria-label={`${n} ${n === 1 ? 'Stern' : 'Sterne'}`}
          aria-pressed={!readOnly && value === n}
          onClick={() => onChange && onChange(n)}
          onMouseEnter={() => !readOnly && setHover(n)}
          onMouseLeave={() => !readOnly && setHover(0)}
          className={`${size} rounded leading-none transition ${readOnly ? 'cursor-default' : 'cursor-pointer hover:scale-110'} ${
            n <= Math.round(shown) ? 'text-amber-400' : 'text-gray-300'
          }`}
        >
          ★
        </button>
      ))}
    </div>
  );
}
