'use strict';
/* Parish website server: public site, staff admin (/admin) and a JSON API with role-based access. */
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const helmet = require('helmet');
const session = require('express-session');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const createStore = require('./store');

const PROD = process.env.NODE_ENV === 'production';
const PORT = process.env.PORT || 3000;
const DATA = path.resolve(process.env.DATA_DIR || path.join(__dirname, 'data'));
fs.mkdirSync(DATA, { recursive: true });
if (PROD && !process.env.SESSION_SECRET) { console.error('SESSION_SECRET is required when NODE_ENV=production'); process.exit(1); }

/* ---------- roles: edit this table to change who may do what ---------- */
const ALL = ['masses', 'news', 'events', 'videos', 'images', 'text'];
const ROLES = {
  admin:     { label: 'Administrator (everything, manages staff)', sections: ALL, users: true, comments: true },
  priest:    { label: 'Parish priest / manager (all content)', sections: ALL, comments: true },
  editor:    { label: 'Content editor (news, events, videos, photos, text)', sections: ['news', 'events', 'videos', 'images', 'text'] },
  secretary: { label: 'Parish secretary (Mass times, news, events)', sections: ['masses', 'news', 'events'] },
  media:     { label: 'Media team (videos and photos)', sections: ['videos', 'images'] },
  reviewer:  { label: 'Reviewer (reads comments only)', sections: [], comments: true },
};

/* ---------- validation of everything staff save ---------- */
const str = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const same = (a, b) => crypto.timingSafeEqual(crypto.createHash('sha256').update(String(a)).digest(), crypto.createHash('sha256').update(String(b)).digest());
function parseVideo(u) {
  try {
    const x = new URL(u); const h = x.hostname.replace(/^(www|m)\./, ''); let m;
    if (h === 'youtu.be' && (m = x.pathname.match(/^\/([\w-]{11})/))) return { provider: 'youtube', id: m[1] };
    if (h === 'youtube.com' || h === 'youtube-nocookie.com') {
      const v = x.searchParams.get('v');
      if (v && /^[\w-]{11}$/.test(v)) return { provider: 'youtube', id: v };
      if ((m = x.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]{11})/))) return { provider: 'youtube', id: m[1] };
    }
    if ((h === 'vimeo.com' || h === 'player.vimeo.com') && (m = x.pathname.match(/(\d{6,12})/))) return { provider: 'vimeo', id: m[1] };
  } catch (e) { /* not a link */ }
  return null;
}
function clean(c) {
  const list = (a, keys, max) => (Array.isArray(a) ? a.slice(0, 200) : []).map((x) => {
    const o = {}; keys.forEach((k) => { o[k] = str(x && x[k], k === 'body' ? max : 200); }); return o;
  });
  const masses = list(c.masses, ['day', 'time', 'place'], 200);
  masses.forEach((m, i) => { m.home = !!(c.masses[i] && c.masses[i].home); });
  const images = {};
  Object.entries(c.images || {}).slice(0, 300).forEach(([k, v]) => {
    if (/^[a-z0-9-]{1,80}$/.test(k) && /^\/(uploads\/[a-f0-9]{24}|photos\/[A-Za-z0-9_-]{1,80})\.(jpg|png|webp)$/.test(v)) images[k] = v;
  });
  const videos = list(c.videos, ['title', 'url', 'tag', 'body'], 600)
    .map((v) => Object.assign(v, parseVideo(v.url))).filter((v) => v.provider && v.title);
  return { masses, news: list(c.news, ['title', 'body', 'tag', 'meta'], 1000), events: list(c.events, ['title', 'body', 'tag', 'meta'], 1000), videos, text: list(c.text, ['orig', 'en', 'am'], 1000).filter((t) => t.orig), images };
}

const A = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

(async () => {
  const store = await createStore(DATA);
  console.log('Storage: ' + store.kind);
  const audit = async (user, action) => { const l = await store.get('audit', []); l.push({ at: new Date().toISOString(), user: String(user).replace(/\W/g, '').slice(0, 40), action }); await store.set('audit', l.slice(-500)); };
  const getUsers = async () => (await store.get('users', [])).map((u) => Object.assign({ role: 'admin' }, u));

  /* First start: admin account from environment variables, and sample content */
  const eu = process.env.ADMIN_USERNAME, ep = process.env.ADMIN_PASSWORD;
  if (eu && ep) {
    if (!/^[a-z0-9._-]{3,30}$/.test(eu) || ep.length < 12) console.error('ADMIN_USERNAME must be 3-30 characters (a-z 0-9 . _ -) and ADMIN_PASSWORD at least 12 characters');
    else { const users = (await getUsers()).filter((u) => u.username !== eu); users.push({ username: eu, role: 'admin', hash: bcrypt.hashSync(ep, 12) }); await store.set('users', users); console.log('Admin account ready: ' + eu); }
  }
  const seed = path.join(__dirname, 'seed', 'content.json');
  if (!(await store.get('content', null)) && fs.existsSync(seed)) { await store.set('content', JSON.parse(fs.readFileSync(seed, 'utf8'))); console.log('Sample content loaded'); }

  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(helmet({ contentSecurityPolicy: { useDefaults: false, directives: {
    defaultSrc: ["'self'"], scriptSrc: ["'self'"],
    styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'], fontSrc: ['https://fonts.gstatic.com'],
    imgSrc: ["'self'", 'data:', 'https://i.ytimg.com'], connectSrc: ["'self'", 'https://formspree.io'],
    frameSrc: ['https://www.youtube-nocookie.com', 'https://player.vimeo.com'],
    objectSrc: ["'none'"], frameAncestors: ["'none'"], formAction: ["'self'"], baseUri: ["'self'"] } } }));

  if (process.env.REVIEW_PASSWORD) {
    app.use((req, res, next) => {
      const [scheme, token] = (req.headers.authorization || '').split(' ');
      const pass = Buffer.from(token || '', 'base64').toString().split(':').slice(1).join(':');
      if (scheme === 'Basic' && same(pass, process.env.REVIEW_PASSWORD)) return next();
      res.set('WWW-Authenticate', 'Basic realm="Parish website review"').status(401).send('Password required');
    });
  }
  app.use(express.json({ limit: '400kb' }));
  app.use(session({ name: 'sid', secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'), resave: false, saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'strict', secure: PROD, maxAge: 2 * 3600 * 1000 } }));

  /* Logged in + current role + CSRF token on every change */
  const auth = A(async (req, res, next) => {
    if (!req.session.user) return res.status(401).json({ error: 'Please log in' });
    const u = (await getUsers()).find((x) => x.username === req.session.user);
    if (!u) return req.session.destroy(() => res.status(401).json({ error: 'Account no longer exists' }));
    req.me = { username: u.username, role: u.role in ROLES ? u.role : 'reviewer' };
    if (req.method !== 'GET' && req.get('x-csrf-token') !== req.session.csrf) return res.status(403).json({ error: 'Session expired, reload the page' });
    next();
  });
  const needSection = (s) => (req, res, next) => (ROLES[req.me.role].sections.includes(s) ? next() : res.status(403).json({ error: 'Your role cannot do this' }));
  const needFlag = (f) => (req, res, next) => (ROLES[req.me.role][f] ? next() : res.status(403).json({ error: 'Your role cannot do this' }));
  const meInfo = (u, role, csrf) => ({ user: u, role, roleLabel: ROLES[role].label, sections: ROLES[role].sections, canUsers: !!ROLES[role].users, canComments: !!ROLES[role].comments, csrf,
    roles: Object.entries(ROLES).map(([key, v]) => ({ key, label: v.label })) });

  /* ----- login ----- */
  const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, max: 8, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many attempts. Try again in 15 minutes.' } });
  const DUMMY = bcrypt.hashSync('not-a-password', 12);
  app.post('/api/login', loginLimit, A(async (req, res) => {
    const { username, password } = req.body || {};
    const user = (await getUsers()).find((u) => u.username === String(username));
    const ok = await bcrypt.compare(String(password || ''), user ? user.hash : DUMMY);
    if (!user || !ok) { await audit(username, 'login failed'); return res.status(401).json({ error: 'Wrong username or password' }); }
    req.session.regenerate(async () => {
      req.session.user = user.username; req.session.csrf = crypto.randomBytes(24).toString('hex');
      await audit(user.username, 'login');
      res.json(meInfo(user.username, user.role in ROLES ? user.role : 'reviewer', req.session.csrf));
    });
  }));
  app.get('/api/me', A(async (req, res) => {
    const u = req.session.user && (await getUsers()).find((x) => x.username === req.session.user);
    res.json(u ? meInfo(u.username, u.role in ROLES ? u.role : 'reviewer', req.session.csrf) : {});
  }));
  app.post('/api/logout', auth, A(async (req, res) => { await audit(req.me.username, 'logout'); req.session.destroy(() => res.json({ ok: true })); }));

  /* ----- content: each role may only change its own sections ----- */
  app.get('/api/content', A(async (req, res) => { res.set('Cache-Control', 'no-cache'); res.json(await store.get('content', {})); }));
  app.get('/api/slots', auth, (req, res) => { try { res.json(JSON.parse(fs.readFileSync(path.join(__dirname, 'slots.json'), 'utf8'))); } catch (e) { res.json([]); } });
  app.put('/api/content', auth, A(async (req, res) => {
    const old = await store.get('content', {}); const sub = clean(req.body || {}); const merged = Object.assign({}, old); const changed = [];
    ROLES[req.me.role].sections.forEach((s) => { if (JSON.stringify(old[s]) !== JSON.stringify(sub[s])) changed.push(s); merged[s] = sub[s]; });
    merged.updated = new Date().toISOString();
    await store.set('content', merged);
    await audit(req.me.username, 'saved ' + (changed.join(', ') || 'no changes'));
    res.json(merged);
  }));

  /* ----- photos (JPG, PNG, WebP up to 5 MB, checked by file signature, stored in the database when one is configured) ----- */
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });
  const kind = (b) => (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'jpg' : b.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) ? 'png'
    : b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP' ? 'webp' : null);
  const NAME = /^[a-f0-9]{24}\.(jpg|png|webp)$/;
  app.post('/api/upload', auth, needSection('images'), upload.single('image'), A(async (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'Choose an image file' });
    const ext = kind(req.file.buffer);
    if (!ext) return res.status(400).json({ error: 'Only JPG, PNG or WebP images are allowed' });
    const name = crypto.randomBytes(12).toString('hex') + '.' + ext;
    await store.putImage(name, req.file.buffer); await audit(req.me.username, 'upload ' + name);
    res.json({ url: '/uploads/' + name });
  }));
  app.get('/api/uploads', auth, needSection('images'), A(async (req, res) => res.json((await store.listImages()).filter((f) => NAME.test(f)).map((f) => '/uploads/' + f))));
  app.delete('/api/uploads/:name', auth, needSection('images'), A(async (req, res) => {
    if (!NAME.test(req.params.name)) return res.status(400).json({ error: 'Bad file name' });
    await store.delImage(req.params.name); await audit(req.me.username, 'delete ' + req.params.name); res.json({ ok: true });
  }));
  app.get('/uploads/:name', A(async (req, res) => {
    const img = NAME.test(req.params.name) && (await store.getImage(req.params.name));
    if (!img) return res.status(404).end();
    res.set({ 'Content-Type': img.mime, 'Cache-Control': 'public, max-age=604800, immutable' }).send(img.data);
  }));

  /* ----- staff accounts (administrators only) ----- */
  const okName = (n) => /^[a-z0-9._-]{3,30}$/.test(n || '');
  const admins = (users) => users.filter((u) => u.role === 'admin').length;
  app.get('/api/users', auth, needFlag('users'), A(async (req, res) => res.json((await getUsers()).map((u) => ({ username: u.username, role: u.role })))));
  app.post('/api/users', auth, needFlag('users'), A(async (req, res) => {
    const { username, password, role } = req.body || {}; const users = await getUsers();
    if (!okName(username)) return res.status(400).json({ error: 'Username: 3-30 characters, a-z 0-9 . _ -' });
    if (String(password || '').length < 12) return res.status(400).json({ error: 'Password must be at least 12 characters' });
    if (!(role in ROLES)) return res.status(400).json({ error: 'Choose a role' });
    if (users.some((u) => u.username === username)) return res.status(400).json({ error: 'That username already exists' });
    users.push({ username, role, hash: bcrypt.hashSync(password, 12) }); await store.set('users', users);
    await audit(req.me.username, `created ${username} (${role})`); res.json({ ok: true });
  }));
  app.put('/api/users/:name', auth, needFlag('users'), A(async (req, res) => {
    const users = await getUsers(); const u = users.find((x) => x.username === req.params.name); const { role, password } = req.body || {};
    if (!u) return res.status(404).json({ error: 'No such user' });
    if (role) {
      if (!(role in ROLES)) return res.status(400).json({ error: 'Bad role' });
      if (u.role === 'admin' && role !== 'admin' && admins(users) < 2) return res.status(400).json({ error: 'Keep at least one administrator' });
      u.role = role;
    }
    if (password) { if (String(password).length < 12) return res.status(400).json({ error: 'Password must be at least 12 characters' }); u.hash = bcrypt.hashSync(String(password), 12); }
    await store.set('users', users); await audit(req.me.username, `updated ${u.username}`); res.json({ ok: true });
  }));
  app.delete('/api/users/:name', auth, needFlag('users'), A(async (req, res) => {
    const users = await getUsers(); const u = users.find((x) => x.username === req.params.name);
    if (!u) return res.status(404).json({ error: 'No such user' });
    if (u.username === req.me.username) return res.status(400).json({ error: 'You cannot delete your own account' });
    if (u.role === 'admin' && admins(users) < 2) return res.status(400).json({ error: 'Keep at least one administrator' });
    await store.set('users', users.filter((x) => x !== u)); await audit(req.me.username, `deleted ${u.username}`); res.json({ ok: true });
  }));
  app.get('/api/audit', auth, needFlag('users'), A(async (req, res) => res.json(await store.get('audit', []))));

  /* ----- reviewer comments (REVIEW_MODE=1) ----- */
  const commentLimit = rateLimit({ windowMs: 3600e3, limit: 30, max: 30 });
  app.get('/api/config', (req, res) => res.json({ review: process.env.REVIEW_MODE === '1' }));
  app.post('/api/comments', commentLimit, A(async (req, res) => {
    if (process.env.REVIEW_MODE !== '1') return res.status(404).end();
    const b = req.body || {}; const text = str(b.text, 2000);
    if (!text) return res.status(400).json({ error: 'Please write a comment' });
    const all = await store.get('comments', []); all.push({ at: new Date().toISOString(), name: str(b.name, 80), page: str(b.page, 60), text });
    await store.set('comments', all.slice(-1000)); res.json({ ok: true });
  }));
  app.get('/api/comments', auth, needFlag('comments'), A(async (req, res) => res.json(await store.get('comments', []))));

  app.use('/admin', express.static(path.join(__dirname, 'admin')));
  app.use(express.static(path.join(__dirname, 'public')));
  app.use((err, req, res, next) => {
    if (err && err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'Image is larger than 5 MB' });
    console.error(err); res.status(500).json({ error: 'Server error' });
  });
  app.listen(PORT, () => console.log('Parish site running on port ' + PORT));
})().catch((e) => { console.error(e); process.exit(1); });
