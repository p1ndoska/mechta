const express = require('express');
const prisma = require('./prisma');
const { getRatings } = require('./ratings');
const adminRoutes = require('./admin/routes');
const rooms = require('./rooms');
const texts = require('./texts');
const discounts = require('./discounts');
const bookings = require('./bookings');

const app = express();

// Сайт и API на одном адресе (nginx), поэтому CORS не нужен
app.disable('x-powered-by');
// Запас для длинных текстов страниц из панели администратора
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', db: 'ok' });
  } catch (err) {
    res.status(500).json({ status: 'error', db: err.message });
  }
});

app.get('/api/ratings', async (req, res) => {
  res.json(await getRatings());
});

app.use('/api/rooms', rooms.publicRouter);
app.use('/api/texts', texts.publicRouter);
app.use('/api/discounts', discounts.publicRouter);
app.use('/api/bookings', bookings.publicRouter);
app.use('/api/admin', adminRoutes);

module.exports = app;
