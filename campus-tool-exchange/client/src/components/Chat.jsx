import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../api/axios';

// SQLite stores UTC as "YYYY-MM-DD HH:MM:SS" -> show it in the reader's local time.
function formatTime(sqlDate) {
  const d = new Date(`${sqlDate.replace(' ', 'T')}Z`);
  if (Number.isNaN(d.getTime())) return '';
  const today = new Date().toDateString() === d.toDateString();
  return today
    ? d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) + ' ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
}

// Chat of one reservation. New messages are fetched every few seconds (simple polling).
export default function Chat({ reservationId, userId, readOnly = false, partnerName }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const lastId = useRef(0);
  const listRef = useRef(null);
  const stickToBottom = useRef(true);

  const fetchNew = useCallback(async () => {
    try {
      const res = await api.get(`/reservations/${reservationId}/messages`, { params: { after: lastId.current } });
      if (res.data.length) {
        lastId.current = res.data[res.data.length - 1].id;
        setMessages((m) => [...m, ...res.data]);
      }
    } catch {
      /* a failed poll is retried on the next tick */
    }
  }, [reservationId]);

  useEffect(() => {
    lastId.current = 0;
    setMessages([]);
    fetchNew();
    const timer = setInterval(() => { if (!document.hidden) fetchNew(); }, 4000);
    return () => clearInterval(timer);
  }, [fetchNew]);

  // Keep the newest message in view, unless the reader scrolled up on purpose.
  useEffect(() => {
    const el = listRef.current;
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  function onScroll() {
    const el = listRef.current;
    stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
  }

  async function send(e) {
    e.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setError('');
    try {
      const res = await api.post(`/reservations/${reservationId}/messages`, { body });
      lastId.current = Math.max(lastId.current, res.data.id);
      setMessages((m) => (m.some((x) => x.id === res.data.id) ? m : [...m, res.data]));
      setText('');
      stickToBottom.current = true;
    } catch (err) {
      setError(err.response?.data?.message || 'Nachricht konnte nicht gesendet werden.');
    } finally {
      setSending(false);
    }
  }

  function onKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) send(e);
  }

  return (
    <section className="card mt-5 overflow-hidden" aria-label="Chat">
      <div className="border-b border-gray-100 px-5 py-3">
        <h2 className="text-sm font-bold">Chat{partnerName ? ` mit ${partnerName}` : ''}</h2>
        <p className="text-xs text-gray-500">Klärt hier Details zur Übergabe.</p>
      </div>

      <div ref={listRef} onScroll={onScroll} className="h-72 space-y-2 overflow-y-auto bg-gray-50 px-4 py-4" role="log" aria-live="polite">
        {messages.length === 0 && (
          <p className="pt-24 text-center text-xs text-gray-400">Noch keine Nachrichten. Schreib die erste.</p>
        )}
        {messages.map((m) => {
          const mine = m.sender_id === userId;
          return (
            <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm ${mine ? 'rounded-br-md bg-brand text-white' : 'rounded-bl-md bg-white text-gray-900 shadow-sm'}`}>
                <p className="whitespace-pre-wrap break-words">{m.body}</p>
                <p className={`mt-0.5 text-right text-[10px] ${mine ? 'text-white/70' : 'text-gray-400'}`}>{formatTime(m.created_at)}</p>
              </div>
            </div>
          );
        })}
      </div>

      {readOnly ? (
        <p className="border-t border-gray-100 px-5 py-3 text-xs text-gray-500">Diese Reservierung ist beendet. Der Chat ist nur noch lesbar.</p>
      ) : (
        <form onSubmit={send} className="border-t border-gray-100 p-3">
          {error && <p className="mb-2 text-xs font-medium text-red-600" role="alert">{error}</p>}
          <div className="flex items-end gap-2">
            <textarea
              rows={1}
              maxLength={1000}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Nachricht schreiben …"
              aria-label="Nachricht"
              className="input-field max-h-28 flex-1 resize-none !py-2.5"
            />
            <button type="submit" disabled={sending || !text.trim()} className="btn-primary !px-5 !py-2.5">Senden</button>
          </div>
        </form>
      )}
    </section>
  );
}
