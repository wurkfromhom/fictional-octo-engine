import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { getAuthUrl, handleCallback, initAuth, clearAuth } from './gmail.js';
import { runCategorization } from './categorizer.js';
import { startScheduler } from './scheduler.js';
import { getStore } from './store.js';

const app = express();
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

app.use(cors({ origin: CLIENT_URL }));
app.use(express.json());

// Load saved tokens on startup
initAuth();

// ── Auth ────────────────────────────────────────────────────────────────────

app.get('/api/auth/url', (_req, res) => {
  res.json({ url: getAuthUrl() });
});

app.get('/api/auth/callback', async (req, res) => {
  try {
    await handleCallback(req.query.code);
    res.redirect(`${CLIENT_URL}?auth=success`);
  } catch (err) {
    console.error('Auth callback error:', err.message);
    res.redirect(`${CLIENT_URL}?auth=error`);
  }
});

app.get('/api/auth/status', (_req, res) => {
  const { authenticated } = getStore();
  res.json({ authenticated });
});

app.post('/api/auth/disconnect', (_req, res) => {
  clearAuth();
  res.json({ success: true });
});

// ── Emails ──────────────────────────────────────────────────────────────────

app.post('/api/emails/run', async (_req, res) => {
  const { authenticated, running } = getStore();

  if (!authenticated) return res.status(401).json({ error: 'Not connected to Gmail' });
  if (running) return res.status(409).json({ error: 'Categorization already in progress' });

  try {
    const results = await runCategorization();
    res.json({ success: true, results });
  } catch (err) {
    console.error('Categorization error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/emails/results', (_req, res) => {
  const { lastRun, results, running } = getStore();
  res.json({ lastRun, results, running });
});

// ── Start ───────────────────────────────────────────────────────────────────

startScheduler();

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Email assistant server running on http://localhost:${PORT}`);
});
