// server/index.js  —  start with: node index.js
require('dotenv').config();
const express      = require('express');
const cors         = require('cors');
const cookieParser = require('cookie-parser');
const path         = require('path');
const fs           = require('fs');

const app = express();

// Make sure uploads folder exists
fs.mkdirSync(path.join(__dirname, 'uploads'), { recursive: true });

app.use(cors({ origin: 'http://localhost:3000', credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Serve uploaded images
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// All API routes
app.use('/api', require('./routes'));

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`\n🏛️  CivicPulse API → http://localhost:${PORT}/api`);
  console.log(`   citizen@demo.com / demo123`);
  console.log(`   admin@demo.com   / admin123\n`);
});
