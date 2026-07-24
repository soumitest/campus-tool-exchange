import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';

function timeAgo(dateStr) {
  if (!dateStr) return '';
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'jetzt';
  if (mins < 60) return `${mins} Min.`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} Std.`;
  return `${Math.floor(hours / 24)} T.`;
}

export default function Messages() {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);

  function load() {
    api.get('/messages').then((res) => setConversations(res.data)).finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
    const interval = setInterval(load, 5000); // poll for new messages
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <h1 className="mb-1 font-display text-2xl font-extrabold">Nachrichten</h1>
      <p className="mb-6 text-sm text-gray-500">Deine Unterhaltungen rund um Werkzeuge.</p>

      {loading ? (
        <p className="text-sm text-gray-400">Lädt…</p>
      ) : conversations.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="text-sm text-gray-400">Noch keine Nachrichten. Schreib einem Werkzeugbesitzer über die Werkzeugseite.</p>
        </div>
      ) : (
        <div className="card divide-y divide-gray-100 overflow-hidden">
          {conversations.map((c) => (
            <Link
              key={`${c.tool_id}-${c.other_user_id}`}
              to={`/messages/${c.tool_id}/${c.other_user_id}`}
              className="flex items-center gap-3 px-5 py-4 transition hover:bg-brand-light/40"
            >
              <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-brand-light text-sm font-bold text-brand-dark">
                {c.other_user_name?.split(' ').map((n) => n[0]).join('').slice(0, 2)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-bold">{c.other_user_name}</p>
                  <span className="flex-shrink-0 text-[11px] text-gray-400">{timeAgo(c.last_message_at)}</span>
                </div>
                <p className="truncate text-xs text-gray-400">🔧 {c.tool_name}</p>
                <p className="truncate text-xs text-gray-500">
                  {c.last_message_is_mine && <span className="text-gray-400">Du: </span>}
                  {c.last_message}
                </p>
              </div>
              {c.unread_count > 0 && (
                <span className="flex h-5 min-w-[20px] flex-shrink-0 items-center justify-center rounded-full bg-brand px-1.5 text-[10px] font-bold text-white">
                  {c.unread_count}
                </span>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
