// ============================================================
// Message controller: simple per-tool conversations between two
// users (the tool's owner and someone interested in it).
// ============================================================
const db = require('../config/db');

// GET /api/messages — list of conversations for the logged-in user,
// most recently active first, with last message + unread count.
function getConversations(req, res) {
  const userId = req.user.id;

  const convos = db.prepare(`
    SELECT
      m.tool_id,
      CASE WHEN m.sender_id = ? THEN m.receiver_id ELSE m.sender_id END AS other_user_id,
      MAX(m.created_at) AS last_message_at
    FROM messages m
    WHERE m.sender_id = ? OR m.receiver_id = ?
    GROUP BY m.tool_id, other_user_id
    ORDER BY last_message_at DESC
  `).all(userId, userId, userId);

  const getTool = db.prepare('SELECT id, name, image_url FROM tools WHERE id = ?');
  const getUser = db.prepare('SELECT id, name FROM users WHERE id = ?');
  const getLastMessage = db.prepare(`
    SELECT content, sender_id, created_at FROM messages
    WHERE tool_id = ? AND ((sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?))
    ORDER BY created_at DESC LIMIT 1
  `);
  const getUnreadCount = db.prepare(`
    SELECT COUNT(*) AS count FROM messages
    WHERE tool_id = ? AND receiver_id = ? AND sender_id = ? AND read_at IS NULL
  `);

  const result = convos.map((c) => {
    const tool = getTool.get(c.tool_id);
    const otherUser = getUser.get(c.other_user_id);
    const lastMessage = getLastMessage.get(c.tool_id, userId, c.other_user_id, c.other_user_id, userId);
    const unreadCount = getUnreadCount.get(c.tool_id, userId, c.other_user_id).count;

    return {
      tool_id: c.tool_id,
      tool_name: tool ? tool.name : 'Werkzeug gelöscht',
      tool_image_url: tool ? tool.image_url : null,
      other_user_id: c.other_user_id,
      other_user_name: otherUser ? otherUser.name : 'Unbekannt',
      last_message: lastMessage ? lastMessage.content : '',
      last_message_at: c.last_message_at,
      last_message_is_mine: lastMessage ? lastMessage.sender_id === userId : false,
      unread_count: unreadCount,
    };
  });

  res.json(result);
}

// GET /api/messages/:toolId/:otherUserId — full thread with one user
// about one tool. Marks their messages to me as read.
function getThread(req, res) {
  const userId = req.user.id;
  const { toolId, otherUserId } = req.params;

  const tool = db.prepare('SELECT id, name, owner_id, image_url FROM tools WHERE id = ?').get(toolId);
  if (!tool) {
    return res.status(404).json({ message: 'Werkzeug nicht gefunden.' });
  }

  const otherUser = db.prepare('SELECT id, name FROM users WHERE id = ?').get(otherUserId);
  if (!otherUser) {
    return res.status(404).json({ message: 'Benutzer nicht gefunden.' });
  }

  const messages = db.prepare(`
    SELECT * FROM messages
    WHERE tool_id = ? AND ((sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?))
    ORDER BY created_at ASC
  `).all(toolId, userId, otherUserId, otherUserId, userId);

  db.prepare(`
    UPDATE messages SET read_at = CURRENT_TIMESTAMP
    WHERE tool_id = ? AND sender_id = ? AND receiver_id = ? AND read_at IS NULL
  `).run(toolId, otherUserId, userId);

  res.json({ tool, other_user: otherUser, messages });
}

// POST /api/messages  { tool_id, receiver_id, content }
function sendMessage(req, res) {
  const userId = req.user.id;
  const { tool_id, receiver_id, content } = req.body;

  if (!tool_id || !receiver_id || !content || !content.trim()) {
    return res.status(400).json({ message: 'tool_id, receiver_id und content sind erforderlich.' });
  }
  if (Number(receiver_id) === userId) {
    return res.status(400).json({ message: 'Du kannst dir nicht selbst schreiben.' });
  }

  const tool = db.prepare('SELECT id FROM tools WHERE id = ?').get(tool_id);
  if (!tool) {
    return res.status(404).json({ message: 'Werkzeug nicht gefunden.' });
  }
  const receiver = db.prepare('SELECT id FROM users WHERE id = ?').get(receiver_id);
  if (!receiver) {
    return res.status(404).json({ message: 'Empfänger nicht gefunden.' });
  }

  const insert = db.prepare(`
    INSERT INTO messages (tool_id, sender_id, receiver_id, content)
    VALUES (?, ?, ?, ?)
  `);
  const result = insert.run(tool_id, userId, receiver_id, content.trim());

  const message = db.prepare('SELECT * FROM messages WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(message);
}

module.exports = { getConversations, getThread, sendMessage };
