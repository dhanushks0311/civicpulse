// server/routes.js
// All API routes in one place — easy to find and read

const express    = require('express');
const bcrypt     = require('bcryptjs');
const jwt        = require('jsonwebtoken');
const multer     = require('multer');
const nodemailer = require('nodemailer');
const path       = require('path');
const db         = require('./db');
const { auth, adminOnly, SECRET } = require('./middleware');

const router = express.Router();

// File uploads go to /uploads folder
const upload = multer({
  dest: path.join(__dirname, 'uploads'),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
});

// Auto-increment reference numbers (CMP-0001, VIO-0001 etc.)
const nextRef = (table, prefix) => {
  const n = db.prepare(`SELECT COUNT(*) as n FROM ${table}`).get().n + 1;
  return `${prefix}-${String(n).padStart(4, '0')}`;
};

// ─────────────────────────────────────────────────────────────────────────────
//  AUTH
// ─────────────────────────────────────────────────────────────────────────────

// POST /api/auth/register
router.post('/auth/register', (req, res) => {
  const { firstname, lastname, email, phone, ward, password, adminCode } = req.body;

  if (!firstname || !lastname || !email || !phone || !ward || !password)
    return res.status(400).json({ error: 'All fields are required.' });
  if (password.length < 6)
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });

  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
  if (exists) return res.status(409).json({ error: 'Email already registered.' });

  const role = adminCode === 'CIVIC@ADMIN' ? 'admin' : 'citizen';
  const hash = bcrypt.hashSync(password, 10);
  const name = `${firstname.trim()} ${lastname.trim()}`;

  const { lastInsertRowid: id } = db.prepare(
    'INSERT INTO users (name,email,password,phone,ward,role) VALUES (?,?,?,?,?,?)'
  ).run(name, email.toLowerCase(), hash, phone, ward, role);

  const user  = db.prepare('SELECT id,name,email,role,ward,phone,points FROM users WHERE id=?').get(id);
  const token = jwt.sign({ id: user.id, role: user.role, name: user.name }, SECRET, { expiresIn: '7d' });

  res.cookie('token', token, { httpOnly: true, maxAge: 7 * 24 * 60 * 60 * 1000, sameSite: 'lax' });
  res.json({ user, token });
});

// POST /api/auth/login
router.post('/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required.' });

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase().trim());
  if (!user)                        return res.status(401).json({ error: 'No account with this email.' });
  if (!bcrypt.compareSync(password, user.password))
                                    return res.status(401).json({ error: 'Wrong password.' });

  const token = jwt.sign({ id: user.id, role: user.role, name: user.name }, SECRET, { expiresIn: '7d' });
  res.cookie('token', token, { httpOnly: true, maxAge: 7 * 24 * 60 * 60 * 1000, sameSite: 'lax' });

  const { password: _, otp: __, otp_expiry: ___, ...safe } = user;
  res.json({ user: safe, token });
});

// POST /api/auth/logout
router.post('/auth/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ ok: true });
});

// GET /api/auth/me — check active session
router.get('/auth/me', auth, (req, res) => {
  const user = db.prepare('SELECT id,name,email,role,ward,phone,points FROM users WHERE id=?').get(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found.' });
  res.json({ user });
});

// POST /api/auth/forgot — send OTP email
router.post('/auth/forgot', (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'Email required.' });

  const user = db.prepare('SELECT id,name,email FROM users WHERE email=?').get(email.toLowerCase());
  if (!user) return res.status(404).json({ error: 'No account with this email.' });

  const otp    = String(Math.floor(100000 + Math.random() * 900000));
  const expiry = Date.now() + 10 * 60 * 1000; // 10 min
  db.prepare('UPDATE users SET otp=?, otp_expiry=? WHERE id=?').run(otp, expiry, user.id);

  // If EMAIL_USER is set in env, send real email. Otherwise show OTP in response (dev mode).
  if (process.env.EMAIL_USER) {
    nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
    }).sendMail({
      from: `CivicPulse <${process.env.EMAIL_USER}>`,
      to:   user.email,
      subject: 'Your CivicPulse OTP',
      html: `<p>Hi <b>${user.name}</b>,</p>
             <p>Your OTP: <b style="font-size:24px;letter-spacing:6px">${otp}</b></p>
             <p>Expires in 10 minutes.</p>`
    }).catch(err => console.error('Email failed:', err));
    res.json({ message: 'OTP sent to your email.' });
  } else {
    // Dev mode — return OTP directly so you can test without email setup
    res.json({ message: 'Dev mode — OTP shown below.', devOtp: otp });
  }
});

// POST /api/auth/reset — verify OTP and set new password
router.post('/auth/reset', (req, res) => {
  const { email, otp, newPassword } = req.body;
  if (!email || !otp || !newPassword) return res.status(400).json({ error: 'All fields required.' });
  if (newPassword.length < 6) return res.status(400).json({ error: 'Password must be 6+ characters.' });

  const user = db.prepare('SELECT * FROM users WHERE email=?').get(email.toLowerCase());
  if (!user || !user.otp)           return res.status(400).json({ error: 'Request a new OTP first.' });
  if (Date.now() > user.otp_expiry) return res.status(400).json({ error: 'OTP expired.' });
  if (user.otp !== otp)             return res.status(400).json({ error: 'Incorrect OTP.' });

  db.prepare('UPDATE users SET password=?, otp=NULL, otp_expiry=NULL WHERE id=?')
    .run(bcrypt.hashSync(newPassword, 10), user.id);
  res.json({ message: 'Password reset successfully.' });
});

// ─────────────────────────────────────────────────────────────────────────────
//  COMPLAINTS
// ─────────────────────────────────────────────────────────────────────────────

// POST /api/complaints — citizen submits complaint
router.post('/complaints', auth, upload.single('image'), (req, res) => {
  const { title, category, description, priority, latitude, longitude } = req.body;
  if (!title || !category || !description) return res.status(400).json({ error: 'Title, category and description required.' });

  const ref = nextRef('complaints', 'CMP');
  const { lastInsertRowid: id } = db.prepare(
    `INSERT INTO complaints (ref_no,user_id,title,category,description,priority,latitude,longitude,image)
     VALUES (?,?,?,?,?,?,?,?,?)`
  ).run(ref, req.user.id, title, category, description, priority || 'Medium',
        latitude || null, longitude || null, req.file?.filename || null);

  db.prepare(`INSERT INTO complaint_timeline (complaint_id,status,note) VALUES (?,?,?)`)
    .run(id, 'Pending', 'Complaint submitted');

  res.json(db.prepare('SELECT * FROM complaints WHERE id=?').get(id));
});

// GET /api/complaints/mine — citizen's own complaints
router.get('/complaints/mine', auth, (req, res) => {
  const { status, search } = req.query;
  let q = `SELECT c.*, u.name as citizen FROM complaints c JOIN users u ON c.user_id=u.id WHERE c.user_id=?`;
  const p = [req.user.id];
  if (status) { q += ' AND c.status=?'; p.push(status); }
  if (search) { q += ' AND (c.title LIKE ? OR c.ref_no LIKE ?)'; p.push(`%${search}%`, `%${search}%`); }
  q += ' ORDER BY c.created_at DESC';
  res.json(db.prepare(q).all(...p));
});

// GET /api/complaints/stats — admin dashboard numbers
router.get('/complaints/stats', auth, adminOnly, (req, res) => {
  const q = s => db.prepare(`SELECT COUNT(*) as n FROM complaints WHERE status=?`).get(s).n;
  res.json({
    total:      db.prepare('SELECT COUNT(*) as n FROM complaints').get().n,
    pending:    q('Pending'),
    inProgress: q('In Progress'),
    resolved:   q('Resolved'),
    citizens:   db.prepare("SELECT COUNT(*) as n FROM users WHERE role='citizen'").get().n,
    violations: db.prepare('SELECT COUNT(*) as n FROM violations').get().n,
    pendingV:   db.prepare("SELECT COUNT(*) as n FROM violations WHERE status='Pending'").get().n,
    byCategory: db.prepare(`SELECT category, COUNT(*) as count FROM complaints GROUP BY category`).all(),
    recent:     db.prepare(`SELECT c.ref_no,c.title,c.created_at,u.name as citizen
                            FROM complaints c JOIN users u ON c.user_id=u.id
                            ORDER BY c.created_at DESC LIMIT 6`).all(),
  });
});

// GET /api/complaints/:id — full detail + timeline
router.get('/complaints/:id', auth, (req, res) => {
  const c = db.prepare(`SELECT c.*,u.name as citizen,u.email as citizen_email
                        FROM complaints c JOIN users u ON c.user_id=u.id WHERE c.id=?`).get(req.params.id);
  if (!c) return res.status(404).json({ error: 'Not found.' });
  if (req.user.role !== 'admin' && c.user_id !== req.user.id)
    return res.status(403).json({ error: 'Not your complaint.' });
  const timeline = db.prepare('SELECT * FROM complaint_timeline WHERE complaint_id=? ORDER BY at ASC').all(req.params.id);
  res.json({ ...c, timeline });
});

// GET /api/complaints — admin gets all
router.get('/complaints', auth, adminOnly, (req, res) => {
  const { status, search } = req.query;
  let q = `SELECT c.*,u.name as citizen FROM complaints c JOIN users u ON c.user_id=u.id WHERE 1=1`;
  const p = [];
  if (status) { q += ' AND c.status=?'; p.push(status); }
  if (search) { q += ' AND (c.title LIKE ? OR c.ref_no LIKE ? OR u.name LIKE ?)'; p.push(`%${search}%`,`%${search}%`,`%${search}%`); }
  q += ' ORDER BY c.created_at DESC';
  res.json(db.prepare(q).all(...p));
});

// PATCH /api/complaints/:id — admin updates status
router.patch('/complaints/:id', auth, adminOnly, (req, res) => {
  const { status, note } = req.body;
  if (!status) return res.status(400).json({ error: 'Status required.' });
  db.prepare(`UPDATE complaints SET status=?,admin_note=?,updated_at=datetime('now') WHERE id=?`)
    .run(status, note || '', req.params.id);
  db.prepare(`INSERT INTO complaint_timeline (complaint_id,status,note) VALUES (?,?,?)`)
    .run(req.params.id, status, note || 'Updated by admin');
  res.json({ ok: true });
});

// ─────────────────────────────────────────────────────────────────────────────
//  VIOLATIONS
// ─────────────────────────────────────────────────────────────────────────────

// POST /api/violations — citizen reports a violation
router.post('/violations', auth, upload.single('image'), (req, res) => {
  const { type, description, latitude, longitude } = req.body;
  if (!type)      return res.status(400).json({ error: 'Violation type required.' });
  if (!latitude)  return res.status(400).json({ error: 'Location is required.' });
  if (!req.file)  return res.status(400).json({ error: 'Photo/video evidence required.' });

  const ref = nextRef('violations', 'VIO');
  const { lastInsertRowid: id } = db.prepare(
    `INSERT INTO violations (ref_no,user_id,type,description,latitude,longitude,image)
     VALUES (?,?,?,?,?,?,?)`
  ).run(ref, req.user.id, type, description || '', latitude, longitude, req.file.filename);

  res.json(db.prepare('SELECT * FROM violations WHERE id=?').get(id));
});

// GET /api/violations/mine — citizen's own reports + points summary
router.get('/violations/mine', auth, (req, res) => {
  const list = db.prepare('SELECT * FROM violations WHERE user_id=? ORDER BY created_at DESC').all(req.user.id);
  const totalPoints = list.filter(v => v.status === 'Approved').reduce((s, v) => s + v.points, 0);
  res.json({ list, totalPoints, approved: list.filter(v=>v.status==='Approved').length, pending: list.filter(v=>v.status==='Pending').length });
});

// GET /api/violations/leaderboard — top citizens by points
router.get('/violations/leaderboard', auth, (req, res) => {
  res.json(db.prepare(`
    SELECT u.id,u.name,u.ward,
           COALESCE(SUM(CASE WHEN v.status='Approved' THEN v.points ELSE 0 END),0) as totalPoints,
           COUNT(CASE WHEN v.status='Approved' THEN 1 END) as reports
    FROM users u LEFT JOIN violations v ON u.id=v.user_id
    WHERE u.role='citizen' GROUP BY u.id ORDER BY totalPoints DESC LIMIT 10
  `).all());
});

// GET /api/violations — admin gets all
router.get('/violations', auth, adminOnly, (req, res) => {
  const { status } = req.query;
  let q = `SELECT v.*,u.name as citizen,u.email as citizen_email FROM violations v JOIN users u ON v.user_id=u.id WHERE 1=1`;
  const p = [];
  if (status) { q += ' AND v.status=?'; p.push(status); }
  q += ' ORDER BY v.created_at DESC';
  res.json(db.prepare(q).all(...p));
});

// PATCH /api/violations/:id/review — admin approve/reject
router.patch('/violations/:id/review', auth, adminOnly, (req, res) => {
  const { decision, points, note } = req.body;
  if (!decision) return res.status(400).json({ error: 'Decision required.' });

  const v = db.prepare('SELECT * FROM violations WHERE id=?').get(req.params.id);
  if (!v) return res.status(404).json({ error: 'Not found.' });

  const awardPts = decision === 'Approved' ? (parseInt(points) || 50) : 0;
  db.prepare(`UPDATE violations SET status=?,points=?,admin_note=? WHERE id=?`)
    .run(decision, awardPts, note || '', req.params.id);
  if (awardPts > 0)
    db.prepare('UPDATE users SET points=points+? WHERE id=?').run(awardPts, v.user_id);

  res.json({ ok: true, message: `${decision}. ${awardPts > 0 ? awardPts + ' pts awarded.' : ''}` });
});

// PATCH /api/violations/:id/cancel-points — admin cancels points (keeps Approved)
router.patch('/violations/:id/cancel-points', auth, adminOnly, (req, res) => {
  const v = db.prepare('SELECT * FROM violations WHERE id=?').get(req.params.id);
  if (!v || v.status !== 'Approved') return res.status(400).json({ error: 'Can only cancel points on approved reports.' });
  db.prepare(`UPDATE violations SET points=0,admin_note='Points cancelled by admin' WHERE id=?`).run(v.id);
  db.prepare('UPDATE users SET points=MAX(0,points-?) WHERE id=?').run(v.points, v.user_id);
  res.json({ ok: true });
});

// PATCH /api/violations/:id/add-points — admin increases points
router.patch('/violations/:id/add-points', auth, adminOnly, (req, res) => {
  const extra = parseInt(req.body.points);
  if (!extra || extra <= 0 || extra > 500) return res.status(400).json({ error: 'Enter 1–500 points.' });
  const v = db.prepare('SELECT * FROM violations WHERE id=?').get(req.params.id);
  if (!v || v.status !== 'Approved') return res.status(400).json({ error: 'Only for approved reports.' });
  db.prepare(`UPDATE violations SET points=points+?,admin_note=? WHERE id=?`)
    .run(extra, `Points increased to ${v.points + extra} by admin`, v.id);
  db.prepare('UPDATE users SET points=points+? WHERE id=?').run(extra, v.user_id);
  res.json({ ok: true, newTotal: v.points + extra });
});

// ─────────────────────────────────────────────────────────────────────────────
//  USERS  (admin)
// ─────────────────────────────────────────────────────────────────────────────

// GET /api/users — all citizens list
router.get('/users', auth, adminOnly, (req, res) => {
  res.json(db.prepare(`
    SELECT u.id,u.name,u.email,u.ward,u.phone,u.points,u.created_at,
           COUNT(c.id) as complaints
    FROM users u LEFT JOIN complaints c ON u.id=c.user_id
    WHERE u.role='citizen' GROUP BY u.id ORDER BY u.created_at DESC
  `).all());
});

module.exports = router;
