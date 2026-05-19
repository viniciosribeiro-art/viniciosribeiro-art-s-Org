import express from 'express';

const app = express();
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'nautica-api', timestamp: new Date().toISOString() });
});

app.get('/api/v1', (_req, res) => {
  res.json({
    name: 'Náutica Booking API',
    version: '1.0.0-starter',
    modules: ['auth', 'tours', 'bookings', 'payments', 'ai', 'admin'],
  });
});

const port = Number(process.env.PORT || 4000);
app.listen(port, () => {
  console.log(`API running at http://localhost:${port}`);
});
