// ============================================================
// Campus Tool Exchange — Express API entry point
// ============================================================
require('dotenv').config();
const express = require('express');
const cors = require('cors');

// A missing secret must never crash logins with a cryptic 500.
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = require('crypto').randomBytes(32).toString('hex');
  console.warn('[warn] JWT_SECRET is not set: using a temporary random secret (logins reset on every restart).');
}

const authRoutes = require('./routes/authRoutes');
const toolRoutes = require('./routes/toolRoutes');
const reservationRoutes = require('./routes/reservationRoutes');
const userRoutes = require('./routes/userRoutes');
const ratingRoutes = require('./routes/ratingRoutes');
const messageRoutes = require('./routes/messageRoutes');
const damageRoutes = require('./routes/damageRoutes');

const app = express();
app.set('trust proxy', 1); // Railway sits behind a proxy (needed for correct client IPs)

app.use(cors());
app.use(express.json({ limit: '5mb' })); // tool photos are sent as small data URLs

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'campus-tool-exchange-api' }));

app.use('/api/auth', authRoutes);
app.use('/api/tools', toolRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/users', userRoutes);
app.use('/api/ratings', ratingRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/damage-reports', damageRoutes);

// Unknown API route
app.use('/api', (req, res) => res.status(404).json({ message: 'Route nicht gefunden.' }));

// Generic error handler (keeps error responses consistent)
app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Die Anfrage ist zu groß (Foto verkleinern).' });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Ungültige Anfrage.' });
  }
  console.error(err);
  res.status(500).json({ message: 'Interner Serverfehler.' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Campus Tool Exchange API läuft auf Port ${PORT}`);
});
