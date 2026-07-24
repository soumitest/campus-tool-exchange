// ============================================================
// Campus Tool Exchange — Express API entry point
// ============================================================
require('dotenv').config();
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/authRoutes');
const toolRoutes = require('./routes/toolRoutes');
const reservationRoutes = require('./routes/reservationRoutes');
const userRoutes = require('./routes/userRoutes');
const messageRoutes = require('./routes/messageRoutes');

const app = express();

app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'campus-tool-exchange-api' }));

app.use('/api/auth', authRoutes);
app.use('/api/tools', toolRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/users', userRoutes);
app.use('/api/messages', messageRoutes);

// Generic error handler (keeps error responses consistent)
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Interner Serverfehler.' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Campus Tool Exchange API läuft auf http://localhost:${PORT}`);
});
