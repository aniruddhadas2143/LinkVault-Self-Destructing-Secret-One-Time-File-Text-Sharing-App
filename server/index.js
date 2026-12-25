import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { rateLimit } from 'express-rate-limit';
import { randomBytes } from 'node:crypto';
import Secret from './Secret.js';
import { encrypt, decrypt } from './crypto.js';

const TTLS = [300, 3600, 86400, 604800]; // seconds
const app = express();
app.set('trust proxy', 1); // Render/Railway sit behind a proxy
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json({ limit: '15mb' }));
app.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

const limit = (max) => rateLimit({
  windowMs: 15 * 60 * 1000, limit: max,
  message: { error: 'Too many requests. Try again in 15 minutes.' },
});

// TTL cleanup runs about once a minute, so check expiry in queries too.
const live = (id) => ({ _id: id, viewsLeft: { $gt: 0 }, expiresAt: { $gt: new Date() } });
const gone = (res) => res.status(404).json({ error: 'This secret expired, was already viewed, or never existed.' });

app.post('/api/secrets', limit(30), async (req, res) => {
  const { text, ttl, maxViews = 1, passphrase = '' } = req.body || {};
  if (typeof text !== 'string' || !text || text.length > 14100000 || !TTLS.includes(ttl) ||
      !Number.isInteger(maxViews) || maxViews < 1 || maxViews > 100 ||
      typeof passphrase !== 'string' || passphrase.length > 200) {
    return res.status(400).json({ error: 'Invalid input. Text or file is too large.' });
  }
  const secret = await Secret.create({
    _id: randomBytes(16).toString('base64url'),
    ...(await encrypt(text, passphrase)),
    hasPassphrase: Boolean(passphrase),
    viewsLeft: maxViews,
    expiresAt: new Date(Date.now() + ttl * 1000),
  });
  res.status(201).json({ id: secret._id, expiresAt: secret.expiresAt });
});

// Metadata only: safe for link-preview bots, consumes nothing.
app.get('/api/secrets/:id', limit(100), async (req, res) => {
  const s = await Secret.findOne(live(req.params.id)).select('hasPassphrase viewsLeft expiresAt');
  if (!s) return gone(res);
  res.json({ hasPassphrase: s.hasPassphrase, viewsLeft: s.viewsLeft, expiresAt: s.expiresAt });
});

app.post('/api/secrets/:id/reveal', limit(20), async (req, res) => {
  const found = await Secret.findOne(live(req.params.id));
  if (!found) return gone(res);
  let text;
  try {
    text = await decrypt(found, String(req.body?.passphrase || ''));
  } catch {
    return res.status(401).json({ error: 'Wrong passphrase. No view was used.' });
  }
  // Atomic claim: of two simultaneous clicks on the last view, only one matches.
  const claimed = await Secret.findOneAndUpdate(
    live(found._id), { $inc: { viewsLeft: -1 } }, { returnDocument: 'after', projection: { viewsLeft: 1 } });
  if (!claimed) return gone(res);
  if (claimed.viewsLeft === 0) await Secret.deleteOne({ _id: claimed._id });
  res.json({ text, viewsLeft: claimed.viewsLeft });
});

app.use((err, req, res, next) => {
  console.error(err.message); // never log request bodies
  res.status(err.status || 500).json({ error: 'Request failed.' });
});

await mongoose.connect(process.env.MONGO_URI);
const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`API on :${port}`));
