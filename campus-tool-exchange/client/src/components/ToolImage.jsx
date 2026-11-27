import { useState } from 'react';
import api from '../api/axios';

// Picture for a tool, in this order:
//   1. the photo uploaded by the owner (GET /api/tools/:id/image)
//   2. a real photo you drop into /public/images/categories/<category>.jpg
//   3. the built-in illustration /images/categories/<category>.svg
export default function ToolImage({ toolId, category, hasImage, alt = '', className = '' }) {
  const sources = [
    hasImage && toolId ? `${api.defaults.baseURL}/tools/${toolId}/image` : null,
    category ? `/images/categories/${category}.jpg` : null,
    category ? `/images/categories/${category}.svg` : null,
  ].filter(Boolean);

  const [index, setIndex] = useState(0);
  const src = sources[index];

  return (
    <div className={`flex items-center justify-center overflow-hidden bg-brand-light ${className}`}>
      {src ? (
        <img
          key={src}
          src={src}
          alt={alt}
          loading="lazy"
          className="h-full w-full object-cover"
          onError={() => setIndex((i) => i + 1)}
        />
      ) : (
        <span className="text-xs font-semibold text-gray-400">Kein Foto</span>
      )}
    </div>
  );
}
