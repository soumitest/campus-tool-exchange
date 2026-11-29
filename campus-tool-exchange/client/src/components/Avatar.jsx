import { useEffect, useState } from 'react';
import api from '../api/axios';
import { initials } from '../lib/format.js';

// Round profile picture; falls back to the person's initials.
// `rev` changes after an upload so the browser reloads the new picture.
export default function Avatar({ userId, name, hasAvatar, rev = 0, alt = '', className = 'h-9 w-9 text-xs', fallbackBg = 'bg-brand-light' }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [userId, hasAvatar, rev]);

  if (hasAvatar && userId && !failed) {
    return (
      <img
        src={`${api.defaults.baseURL}/users/${userId}/avatar?v=${rev}`}
        alt={alt}
        className={`shrink-0 rounded-full object-cover ${className}`}
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <div className={`flex shrink-0 items-center justify-center rounded-full font-bold text-brand-dark ${fallbackBg} ${className}`} aria-hidden={alt ? undefined : true}>
      {initials(name)}
    </div>
  );
}
