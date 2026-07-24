import { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext.jsx';

export default function MessageThread() {
  const { toolId, otherUserId } = useParams();
  const { user } = useAuth();
  const [thread, setThread] = useState(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef(null);

  function load() {
    api.get(`/messages/${toolId}/${otherUserId}`).then((res) => setThread(res.data));
  }

  useEffect(() => {
    load();
    const interval = setInterval(load, 4000); // poll for new messages
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toolId, otherUserId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [thread?.messages?.length]);

  async function handleSend(e) {
    e.preventDefault();
    if (!text.trim()) return;

    setError('');
    setSending(true);
    try {
      await api.post('/messages', { tool_id: Number(toolId), receiver_id: Number(otherUserId), content: text });
      setText('');
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Nachricht konnte nicht gesendet werden.');
    } finally {
      setSending(false);
    }
  }

  if (!thread) return <p className="p-10 text-center text-sm text-gray-400">Lädt…</p>;

  return (
    <div className="mx-auto flex h-[calc(100vh-73px)] max-w-2xl flex-col px-6 py-6">
      <div className="mb-4 flex items-center gap-3 border-b border-gray-100 pb-4">
        <Link to="/messages" className="text-sm text-gray-400 hover:text-brand-dark">←</Link>
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-light text-xs font-bold text-brand-dark">
          {thread.other_user.name?.split(' ').map((n) => n[0]).join('').slice(0, 2)}
        </div>
        <div>
          <p className="text-sm font-bold">{thread.other_user.name}</p>
          <Link to={`/tools/${thread.tool.id}`} className="text-xs text-gray-400 hover:text-brand-dark">
            🔧 {thread.tool.name}
          </Link>
        </div>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto pb-4">
        {thread.messages.length === 0 && (
          <p className="mt-10 text-center text-sm text-gray-400">
            Schreib {thread.other_user.name} eine Nachricht zu „{thread.tool.name}".
          </p>
        )}
        {thread.messages.map((m) => {
          const mine = m.sender_id === user.id;
          return (
            <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm ${
                  mine ? 'bg-brand text-white' : 'bg-gray-100 text-gray-900'
                }`}
              >
                <p>{m.content}</p>
                <p className={`mt-1 text-[10px] ${mine ? 'text-white/70' : 'text-gray-400'}`}>
                  {new Date(m.created_at).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {error && <p className="mb-2 text-xs font-medium text-red-600">{error}</p>}

      <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-gray-100 pt-4">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Nachricht schreiben…"
          className="input-field flex-1"
        />
        <button type="submit" disabled={sending} className="btn-primary !py-3">
          Senden
        </button>
      </form>
    </div>
  );
}
