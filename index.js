const express = require('express');
const crypto = require('crypto');
const axios = require('axios');

const app = express();
const PORT = 4000;

const WEBHOOK_URL = 'http://localhost:3000/api/projects/fd2c72b6-13e4-4c3b-a004-51da00216d17/webhook';
const WEBHOOK_SECRET = '70815a1aafe1dcdd6f9005ecaeef2b0be48e721b4afa8333f27ca7deda018d30';

// GET /
app.get('/', (req, res) => {
  res.json({ message: 'Hello World' });
});

// GET /api/data — returns a list of dummy data
app.get('/api/data', (req, res) => {
  const data = [
    { id: 1, name: 'Alice', role: 'Engineer' },
    { id: 2, name: 'Bob', role: 'Designer' },
    { id: 3, name: 'Carol', role: 'Manager' },
  ];
  res.json({ data });
});

// GET /api/crash — intentionally throws a null pointer error
app.get('/api/crash', (req, res, next) => {
  try {
    const obj = null;
    // eslint-disable-next-line no-unused-expressions
    obj.property; // TypeError: Cannot read properties of null
  } catch (err) {
    next(err);
  }
});

// Global error handler — sends error details to the webhook
app.use(async (err, req, res, next) => {
  const body = JSON.stringify({
    message: `${err.name}: ${err.message}`,
    stackTrace: (err.stack || '').split('\n').slice(1, 3).join(' ').trim(),
  });

  const sig = 'sha256=' + crypto
    .createHmac('sha256', WEBHOOK_SECRET)
    .update(body)
    .digest('hex');

  try {
    await axios.post(WEBHOOK_URL, JSON.parse(body), {
      headers: {
        'Content-Type': 'application/json',
        'X-Logfix-Signature': sig,
      },
    });
    console.log('[webhook] Error reported successfully');
  } catch (webhookErr) {
    console.error('[webhook] Failed to report error:', webhookErr.message);
  }

  res.status(500).json({ error: err.message });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
