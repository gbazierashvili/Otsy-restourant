'use strict';

const express = require('express');
const multer = require('multer');
const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');
const db = require('./db');
const auth = require('./auth');

const router = express.Router();

/* ----------------------------- File uploads ----------------------------- */
// Uploaded images are stored on the persistent volume when UPLOADS_DIR is set
// (e.g. /data/uploads on Railway). Falls back to public/uploads locally so
// development behaves exactly as before.
const UPLOAD_DIR = process.env.UPLOADS_DIR || path.join(__dirname, '..', 'public', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase().slice(0, 6) || '.jpg';
    const name = crypto.randomBytes(12).toString('hex') + ext;
    cb(null, name);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 6 * 1024 * 1024 }, // 6MB
  fileFilter: (req, file, cb) => {
    if (ALLOWED_MIME.has(file.mimetype)) cb(null, true);
    else cb(new Error('invalid_file_type'));
  },
});

/* ------------------------------- Helpers -------------------------------- */
function bool(v) { return v === true || v === 1 || v === '1' || v === 'true' ? 1 : 0; }
function int(v, def = 0) { const n = parseInt(v, 10); return Number.isFinite(n) ? n : def; }
function str(v) { return typeof v === 'string' ? v.trim() : ''; }

/* ============================ PUBLIC ROUTES ============================= */

// Full menu grouped by category (only active/available shown)
router.get('/menu', (req, res) => {
  const cats = db.prepare(
    `SELECT id, slug, name_ka, name_en, name_ru, sort_order
     FROM categories WHERE is_active = 1 ORDER BY sort_order, id`
  ).all();

  const dishStmt = db.prepare(
    `SELECT id, name_ka, name_en, name_ru, desc_ka, desc_en, desc_ru,
            price, image, is_vegetarian, is_gluten_free, is_signature
     FROM dishes
     WHERE category_id = ? AND is_available = 1
     ORDER BY sort_order, id`
  );

  const result = cats.map((c) => ({
    ...c,
    dishes: dishStmt.all(c.id),
  }));

  res.json({ categories: result });
});

// Public restaurant info / settings
router.get('/info', (req, res) => {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const info = {};
  for (const r of rows) info[r.key] = r.value;
  res.json(info);
});

/* ============================ AUTH ROUTES ============================== */

router.post('/auth/login', (req, res) => {
  const username = str(req.body.username);
  const password = String(req.body.password || '');
  if (!username || !password) return res.status(400).json({ error: 'missing_credentials' });

  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  if (!user || !auth.verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'invalid_credentials' });
  }
  const token = auth.issueToken(user);
  auth.setAuthCookie(res, token);
  res.json({ ok: true, user: { username: user.username, role: user.role } });
});

router.post('/auth/logout', (req, res) => {
  auth.clearAuthCookie(res);
  res.json({ ok: true });
});

router.get('/auth/me', auth.requireAuth, (req, res) => {
  res.json({ user: { username: req.user.username, role: req.user.role } });
});

router.post('/auth/change-password', auth.requireAuth, (req, res) => {
  const current = String(req.body.current || '');
  const next = String(req.body.next || '');
  if (next.length < 8) return res.status(400).json({ error: 'password_too_short' });
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.sub);
  if (!user || !auth.verifyPassword(current, user.password_hash)) {
    return res.status(401).json({ error: 'wrong_current_password' });
  }
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?')
    .run(auth.hashPassword(next), user.id);
  res.json({ ok: true });
});

/* ============================ ADMIN ROUTES ============================= */
// All admin routes below require auth

// --- Categories ---
router.get('/admin/categories', auth.requireAuth, (req, res) => {
  const cats = db.prepare('SELECT * FROM categories ORDER BY sort_order, id').all();
  res.json({ categories: cats });
});

router.post('/admin/categories', auth.requireAuth, (req, res) => {
  const b = req.body;
  const slug = str(b.slug) || str(b.name_en).toLowerCase().replace(/[^a-z0-9]+/g, '-');
  if (!slug || !str(b.name_ka) || !str(b.name_en) || !str(b.name_ru)) {
    return res.status(400).json({ error: 'missing_fields' });
  }
  try {
    const info = db.prepare(
      `INSERT INTO categories (slug, name_ka, name_en, name_ru, sort_order, is_active)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(slug, str(b.name_ka), str(b.name_en), str(b.name_ru), int(b.sort_order), bool(b.is_active ?? 1));
    res.json({ ok: true, id: info.lastInsertRowid });
  } catch (e) {
    res.status(400).json({ error: 'slug_exists' });
  }
});

router.put('/admin/categories/:id', auth.requireAuth, (req, res) => {
  const b = req.body;
  const id = int(req.params.id);
  const exists = db.prepare('SELECT id FROM categories WHERE id = ?').get(id);
  if (!exists) return res.status(404).json({ error: 'not_found' });
  db.prepare(
    `UPDATE categories SET name_ka=?, name_en=?, name_ru=?, sort_order=?, is_active=? WHERE id=?`
  ).run(str(b.name_ka), str(b.name_en), str(b.name_ru), int(b.sort_order), bool(b.is_active ?? 1), id);
  res.json({ ok: true });
});

router.delete('/admin/categories/:id', auth.requireAuth, (req, res) => {
  db.prepare('DELETE FROM categories WHERE id = ?').run(int(req.params.id));
  res.json({ ok: true });
});

// --- Dishes ---
router.get('/admin/dishes', auth.requireAuth, (req, res) => {
  const dishes = db.prepare(
    `SELECT d.*, c.name_en AS category_name FROM dishes d
     JOIN categories c ON c.id = d.category_id
     ORDER BY d.category_id, d.sort_order, d.id`
  ).all();
  res.json({ dishes });
});

router.post('/admin/dishes', auth.requireAuth, (req, res) => {
  const b = req.body;
  const category_id = int(b.category_id);
  if (!category_id || !str(b.name_ka) || !str(b.name_en) || !str(b.name_ru)) {
    return res.status(400).json({ error: 'missing_fields' });
  }
  const cat = db.prepare('SELECT id FROM categories WHERE id = ?').get(category_id);
  if (!cat) return res.status(400).json({ error: 'invalid_category' });

  const info = db.prepare(
    `INSERT INTO dishes
      (category_id, name_ka, name_en, name_ru, desc_ka, desc_en, desc_ru,
       price, image, is_vegetarian, is_gluten_free, is_signature, is_available, sort_order)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
  ).run(
    category_id, str(b.name_ka), str(b.name_en), str(b.name_ru),
    str(b.desc_ka), str(b.desc_en), str(b.desc_ru),
    int(b.price), str(b.image),
    bool(b.is_vegetarian), bool(b.is_gluten_free), bool(b.is_signature),
    bool(b.is_available ?? 1), int(b.sort_order)
  );
  res.json({ ok: true, id: info.lastInsertRowid });
});

router.put('/admin/dishes/:id', auth.requireAuth, (req, res) => {
  const b = req.body;
  const id = int(req.params.id);
  const exists = db.prepare('SELECT id FROM dishes WHERE id = ?').get(id);
  if (!exists) return res.status(404).json({ error: 'not_found' });
  db.prepare(
    `UPDATE dishes SET
      category_id=?, name_ka=?, name_en=?, name_ru=?,
      desc_ka=?, desc_en=?, desc_ru=?, price=?, image=?,
      is_vegetarian=?, is_gluten_free=?, is_signature=?, is_available=?, sort_order=?
     WHERE id=?`
  ).run(
    int(b.category_id), str(b.name_ka), str(b.name_en), str(b.name_ru),
    str(b.desc_ka), str(b.desc_en), str(b.desc_ru),
    int(b.price), str(b.image),
    bool(b.is_vegetarian), bool(b.is_gluten_free), bool(b.is_signature),
    bool(b.is_available ?? 1), int(b.sort_order), id
  );
  res.json({ ok: true });
});

router.delete('/admin/dishes/:id', auth.requireAuth, (req, res) => {
  db.prepare('DELETE FROM dishes WHERE id = ?').run(int(req.params.id));
  res.json({ ok: true });
});

// --- Image upload ---
router.post('/admin/upload', auth.requireAuth, (req, res) => {
  upload.single('image')(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message });
    if (!req.file) return res.status(400).json({ error: 'no_file' });
    res.json({ ok: true, url: '/uploads/' + req.file.filename });
  });
});

// --- Settings ---
router.put('/admin/settings', auth.requireAuth, (req, res) => {
  const allowed = ['phone', 'address_ka', 'address_en', 'address_ru', 'hours', 'facebook', 'instagram', 'hero_image', 'about_ka', 'about_en', 'about_ru'];
  const stmt = db.prepare(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  );
  for (const key of allowed) {
    if (key in req.body) stmt.run(key, String(req.body[key] ?? ''));
  }
  res.json({ ok: true });
});

module.exports = router;
