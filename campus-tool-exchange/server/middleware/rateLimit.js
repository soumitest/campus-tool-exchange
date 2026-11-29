// ============================================================
// Tiny in-memory rate limiter (no extra dependency).
// Used on login/register to slow down password guessing.
// ============================================================
function rateLimit({ windowMs = 15 * 60 * 1000, max = 20 } = {}) {
  const hits = new Map(); // ip -> { count, resetAt }

  setInterval(() => {
    const now = Date.now();
    for (const [ip, h] of hits) if (h.resetAt < now) hits.delete(ip);
  }, windowMs).unref();

  return (req, res, next) => {
    const now = Date.now();
    const entry = hits.get(req.ip);
    if (!entry || entry.resetAt < now) {
      hits.set(req.ip, { count: 1, resetAt: now + windowMs });
      return next();
    }
    entry.count += 1;
    if (entry.count > max) {
      return res.status(429).json({ message: 'Zu viele Versuche. Bitte warte ein paar Minuten.' });
    }
    next();
  };
}

module.exports = { rateLimit };
