import 'dotenv/config';
import express from 'express';
import authRouter from './auth.js';

if (!process.env.JWT_SECRET || !process.env.DATABASE_URL) {
  console.error('Set JWT_SECRET and DATABASE_URL in api/.env before starting the API.');
  process.exit(1);
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));

// Only the SwisSchools site may call this API from a browser.
const allowed = (process.env.CORS_ORIGINS || 'https://swisschools.com,https://staging.swisschools.com')
  .split(',')
  .map((s) => s.trim());
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && allowed.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', authRouter);

app.use((req, res) => res.status(404).json({ error: 'Not found.' }));

// Last resort: never send internal error details to the browser.
app.use((err, req, res, next) => {
  console.error(err);
  if (res.headersSent) return next(err);
  res.status(err.type === 'entity.parse.failed' ? 400 : 500).json({
    error: err.type === 'entity.parse.failed' ? 'The request could not be read.' : 'Something went wrong. Please try again.',
  });
});

const port = Number(process.env.PORT || 4300);
// Listens on localhost only. The website proxies /api/auth/* to it.
const server = app.listen(port, '127.0.0.1', () => {
  console.log(`SwisSchools API listening on 127.0.0.1:${port}`);
});

// Another app on this server may already hold the port. Say so plainly and stop,
// rather than letting the process manager restart us in a loop.
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${port} is already in use by another application. Set a free PORT in api/.env.`);
  } else {
    console.error(err);
  }
  process.exit(1);
});
