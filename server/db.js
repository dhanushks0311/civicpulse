// server/db.js
// SQLite database — all tables defined here, easy to read

const Database = require('better-sqlite3');
const bcrypt   = require('bcryptjs');
const path     = require('path');
const fs       = require('fs');

const DB_FILE = path.join(__dirname, 'civicpulse.db');
const db      = new Database(DB_FILE);

db.pragma('journal_mode = WAL');   // faster writes
db.pragma('foreign_keys = ON');    // enforce relationships

// ─────────────────────────────────────────────
//  SCHEMA  (runs once, safe to re-run)
// ─────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT    NOT NULL,
    email      TEXT    NOT NULL UNIQUE,
    password   TEXT    NOT NULL,
    phone      TEXT    NOT NULL,
    ward       TEXT    NOT NULL,
    role       TEXT    NOT NULL DEFAULT 'citizen',   -- 'citizen' or 'admin'
    points     INTEGER NOT NULL DEFAULT 0,
    otp        TEXT,
    otp_expiry INTEGER,
    created_at TEXT    DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS complaints (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    ref_no       TEXT    NOT NULL UNIQUE,             -- e.g. CMP-0001
    user_id      INTEGER NOT NULL REFERENCES users(id),
    title        TEXT    NOT NULL,
    category     TEXT    NOT NULL,
    description  TEXT    NOT NULL,
    priority     TEXT    NOT NULL DEFAULT 'Medium',
    status       TEXT    NOT NULL DEFAULT 'Pending',  -- Pending | In Progress | Resolved
    latitude     REAL,
    longitude    REAL,
    image        TEXT,                                -- filename of uploaded image
    admin_note   TEXT,
    created_at   TEXT    DEFAULT (datetime('now')),
    updated_at   TEXT    DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS complaint_timeline (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    complaint_id INTEGER NOT NULL REFERENCES complaints(id),
    status       TEXT    NOT NULL,
    note         TEXT,
    at           TEXT    DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS violations (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    ref_no       TEXT    NOT NULL UNIQUE,             -- e.g. VIO-0001
    user_id      INTEGER NOT NULL REFERENCES users(id),
    type         TEXT    NOT NULL,
    description  TEXT,
    status       TEXT    NOT NULL DEFAULT 'Pending',  -- Pending | Approved | Rejected
    latitude     REAL    NOT NULL,
    longitude    REAL    NOT NULL,
    image        TEXT    NOT NULL,
    points       INTEGER NOT NULL DEFAULT 0,
    admin_note   TEXT,
    created_at   TEXT    DEFAULT (datetime('now'))
  );
`);

// ─────────────────────────────────────────────
//  SEED DEMO DATA  (only on first run)
// ─────────────────────────────────────────────
const isEmpty = db.prepare('SELECT COUNT(*) as n FROM users').get().n === 0;

if (isEmpty) {
  const h = p => bcrypt.hashSync(p, 10);

  // Demo users
  db.prepare(`INSERT INTO users (name,email,password,phone,ward,role,points) VALUES (?,?,?,?,?,?,?)`)
    .run('Priya Sharma',   'citizen@demo.com', h('demo123'),  '9876543210', 'Ward 12', 'citizen', 150);
  db.prepare(`INSERT INTO users (name,email,password,phone,ward,role,points) VALUES (?,?,?,?,?,?,?)`)
    .run('Amit Patel',     'amit@demo.com',    h('demo123'),  '9876543211', 'Ward 5',  'citizen', 300);
  db.prepare(`INSERT INTO users (name,email,password,phone,ward,role,points) VALUES (?,?,?,?,?,?,?)`)
    .run('Admin Officer',  'admin@demo.com',   h('admin123'), '0000000000', 'HQ',      'admin',   0);

  const u1 = db.prepare('SELECT id FROM users WHERE email=?').get('citizen@demo.com').id;
  const u2 = db.prepare('SELECT id FROM users WHERE email=?').get('amit@demo.com').id;

  // Demo complaints
  db.prepare(`INSERT INTO complaints (ref_no,user_id,title,category,description,priority,status,latitude,longitude,created_at)
              VALUES (?,?,?,?,?,?,?,?,?,?)`)
    .run('CMP-0001', u1, 'Garbage pile near park', 'Garbage', 'Pile of garbage near park entrance for 3 days.', 'High', 'In Progress', 12.9716, 77.5946, '2024-03-01 10:00:00');
  db.prepare(`INSERT INTO complaints (ref_no,user_id,title,category,description,priority,status,latitude,longitude,created_at)
              VALUES (?,?,?,?,?,?,?,?,?,?)`)
    .run('CMP-0002', u1, 'Pothole on Main Street', 'Roads', 'Large pothole causing accidents near bus stop.', 'High', 'Pending', 12.9720, 77.5950, '2024-03-05 09:30:00');
  db.prepare(`INSERT INTO complaints (ref_no,user_id,title,category,description,priority,status,latitude,longitude,created_at)
              VALUES (?,?,?,?,?,?,?,?,?,?)`)
    .run('CMP-0003', u2, 'Street light broken', 'Street Lights', 'Non-functional for 2 weeks on Nehru Road.', 'Medium', 'Resolved', 12.9715, 77.5940, '2024-02-20 08:00:00');

  // Timeline entries for demo complaints
  const c1 = db.prepare('SELECT id FROM complaints WHERE ref_no=?').get('CMP-0001').id;
  const c3 = db.prepare('SELECT id FROM complaints WHERE ref_no=?').get('CMP-0003').id;
  db.prepare(`INSERT INTO complaint_timeline (complaint_id,status,note,at) VALUES (?,?,?,?)`).run(c1,'Pending','Submitted','2024-03-01 10:00:00');
  db.prepare(`INSERT INTO complaint_timeline (complaint_id,status,note,at) VALUES (?,?,?,?)`).run(c1,'In Progress','Assigned to sanitation team','2024-03-02 11:00:00');
  db.prepare(`INSERT INTO complaint_timeline (complaint_id,status,note,at) VALUES (?,?,?,?)`).run(c3,'Pending','Submitted','2024-02-20 08:00:00');
  db.prepare(`INSERT INTO complaint_timeline (complaint_id,status,note,at) VALUES (?,?,?,?)`).run(c3,'Resolved','Street light replaced','2024-02-22 14:00:00');

  // Demo violations
  db.prepare(`INSERT INTO violations (ref_no,user_id,type,description,status,latitude,longitude,image,points,admin_note,created_at)
              VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
    .run('VIO-0001', u2, 'Public Littering', 'Person throwing plastic bags.', 'Approved', 12.9720, 77.5952, 'demo.jpg', 50, 'Verified by officer', '2024-03-03 12:00:00');
  db.prepare(`INSERT INTO violations (ref_no,user_id,type,description,status,latitude,longitude,image,points,created_at)
              VALUES (?,?,?,?,?,?,?,?,?,?)`)
    .run('VIO-0002', u2, 'Illegal Dumping', 'Truck dumping construction debris.', 'Pending', 12.9722, 77.5960, 'demo.jpg', 0, '2024-03-07 15:00:00');

  console.log('✅ Demo data seeded');
}

module.exports = db;
