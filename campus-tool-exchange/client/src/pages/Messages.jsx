// ============================================================
// "Nachrichten": inbox with all conversations (one per
// reservation). Desktop: list left, chat right. Phone: either
// the list or the chat, with a back link.
// ============================================================
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext.jsx';
import Chat from '../components/Chat.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import ToolImage from '../components/ToolImage.jsx';
import { formatMessageTime } from '../lib/format.js';

export default function Messages() {
  const { id } = useParams();
  const selectedId = id ? Number(id) : null;
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let alive = true;
    const load = () =>
      api.get('/messages/conversations')
        .then((res) => { if (alive) { setConversations(res.data); setError(''); } })
        .catch(() => { if (alive) setError('Nachrichten konnten nicht geladen werden.'); })
        .finally(() => { if (alive) setLoading(false); });
    load();
    const timer = setInterval(() => { if (!document.hidden) load(); }, 5000);
    return () => { alive = false; clearInterval(timer); };
  }, [reloadKey]);

  async function deleteConversation() {
    if (!window.confirm('Unterhaltung für dich löschen? Die andere Person behält ihren Chat.')) return;
    try {
      await api.delete(`/messages/conversations/${selectedId}`);
      navigate('/messages');
      setReloadKey((k) => k + 1);
    } catch {
      setError('Die Unterhaltung konnte nicht gelöscht werden.');
    }
  }

  const selected = conversations.find((c) => c.reservation_id === selectedId);
  const closed = selected && ['rejected', 'cancelled'].includes(selected.status);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:px-8">
      <h1 className="mb-5 font-display text-2xl font-extrabold">Nachrichten</h1>
      {error && <div className="alert-error" role="alert">{error}</div>}

      {loading ? (
        <p className="text-sm text-gray-400">Lädt…</p>
      ) : conversations.length === 0 ? (
        <div className="card mx-auto max-w-md p-8 text-center">
          <h2 className="font-display text-base font-extrabold">Noch keine Unterhaltungen</h2>
          <p className="mt-1 text-sm text-gray-500">
            Eine Unterhaltung startet automatisch, sobald du ein Werkzeug anfragst oder jemand dein Werkzeug anfragt.
          </p>
          <Link to="/" className="btn-primary mt-5">Werkzeug finden</Link>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-[320px_1fr]">
          {/* Conversation list */}
          <nav className={`${selectedId ? 'hidden md:block' : 'block'}`} aria-label="Unterhaltungen">
            <ul className="card divide-y divide-gray-100 overflow-hidden">
              {conversations.map((c) => {
                const active = c.reservation_id === selectedId;
                const mine = c.last_sender_id === user?.id;
                return (
                  <li key={c.reservation_id}>
                    <Link
                      to={`/messages/${c.reservation_id}`}
                      aria-current={active ? 'true' : undefined}
                      className={`flex items-center gap-3 px-4 py-3 transition hover:bg-gray-50 ${active ? 'bg-brand-light' : ''}`}
                    >
                      <ToolImage toolId={c.tool_id} category={c.tool_category} hasImage={c.has_image} className="h-12 w-12 shrink-0 rounded-xl" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="truncate text-sm font-bold">{c.partner_name}</p>
                          <span className="shrink-0 text-[10px] text-gray-400">{formatMessageTime(c.last_at)}</span>
                        </div>
                        <p className="truncate text-xs text-gray-500">{c.tool_name}</p>
                        <div className="flex items-center justify-between gap-2">
                          <p className={`truncate text-xs ${c.unread ? 'font-bold text-gray-900' : 'text-gray-400'}`}>
                            {c.last_body ? `${mine ? 'Du: ' : ''}${c.last_body}` : 'Noch keine Nachrichten'}
                          </p>
                          {c.unread > 0 && (
                            <span className="shrink-0 rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-white" aria-label={`${c.unread} ungelesen`}>
                              {c.unread}
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Chat panel */}
          <div className={`${selectedId ? 'block' : 'hidden md:block'}`}>
            {selected ? (
              <>
                <Link to="/messages" className="mb-3 inline-block text-xs font-semibold text-brand-dark md:hidden">‹ Alle Unterhaltungen</Link>
                <div className="card mb-4 flex items-center gap-3 p-3">
                  <ToolImage toolId={selected.tool_id} category={selected.tool_category} hasImage={selected.has_image} className="h-12 w-12 shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{selected.partner_name}</p>
                    <p className="truncate text-xs text-gray-500">{selected.tool_name}</p>
                  </div>
                  <StatusBadge status={selected.status} />
                  <Link to={`/reservations/${selected.reservation_id}`} className="btn-outline hidden !px-4 !py-2 text-xs sm:inline-flex">Reservierung</Link>
                  <button onClick={deleteConversation} className="btn-danger !px-4 !py-2 text-xs" aria-label="Unterhaltung löschen">Löschen</button>
                </div>
                <Chat
                  key={selected.reservation_id}
                  reservationId={selected.reservation_id}
                  userId={user?.id}
                  readOnly={closed}
                  className="mt-0"
                  listClassName="h-[52vh] min-h-[280px]"
                  showHeader={false}
                />
              </>
            ) : (
              <div className="card flex h-64 items-center justify-center p-8 text-center text-sm text-gray-400">
                {selectedId ? 'Unterhaltung nicht gefunden.' : 'Wähle links eine Unterhaltung aus.'}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
