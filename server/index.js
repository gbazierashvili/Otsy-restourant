'use strict';

require('dotenv').config();
const path = require('node:path');
const fs = require('node:fs');
const express = require('express');
const helmet = require('helmet');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');

const routes = require('./routes');

const app = express();
const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, '..', 'public');
// Where uploaded images live. Matches the value used in routes.js.
// On Railway/Render set UPLOADS_DIR to a path on the persistent volume
// (e.g. /data/uploads); locally it defaults to public/uploads.
const UPLOADS_DIR = process.env.UPLOADS_DIR || path.join(PUBLIC_DIR, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

app.set('trust proxy', 1);

// --- Security headers ---
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null,
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);

app.use(compression());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use(cookieParser());

// --- Rate limiters ---
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'too_many_attempts' },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/auth/login', authLimiter);
app.use('/api', apiLimiter);

// --- API ---
app.use('/api', routes);

// Admin panel (before static so /admin serves without a 301 to /admin/)
app.get(['/admin', '/admin/'], (req, res) =>
  res.sendFile(path.join(PUBLIC_DIR, 'admin', 'index.html'))
);

// Uploaded images — served from the persistent volume (or public/uploads
// locally). Placed before the general static handler so it takes priority.
app.use(
  '/uploads',
  express.static(UPLOADS_DIR, {
    maxAge: process.env.NODE_ENV === 'production' ? '7d' : 0,
  })
);

// --- Static files ---
app.use(
  express.static(PUBLIC_DIR, {
    maxAge: process.env.NODE_ENV === 'production' ? '7d' : 0,
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache');
    },
  })
);

// Root
app.get('/', (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'index.html')));

// 404
app.use((req, res) => {
  if (req.path.startsWith('/api')) return res.status(404).json({ error: 'not_found' });
  res.status(404).sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'server_error' });
});

// On first boot against an empty database (e.g. a fresh Railway volume),
// populate it with the demo menu + admin user. This never overwrites
// existing data, so redeploys keep everything the owner has changed.
try {
  const { seedIfEmpty } = require('./seed');
  seedIfEmpty();
} catch (e) {
  console.error('Auto-seed check failed:', e);
}

app.listen(PORT, () => {
  console.log(`OtsY server running on http://localhost:${PORT}`);
});
