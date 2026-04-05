const express  = require('express');
const cors     = require('cors');
const multer   = require('multer');
const path     = require('path');
const fs       = require('fs');

const app  = express();
const PORT = process.env.PORT || 3000;

/* ── ENSURE IMAGES DIRECTORY EXISTS ── */
const imagesDir = path.join(__dirname, 'public', 'images');
if (!fs.existsSync(imagesDir)) fs.mkdirSync(imagesDir, { recursive: true });

/* ── MIDDLEWARE ── */
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

/* ── MULTER STORAGE ── */
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, imagesDir),
  filename: (req, file, cb) => {
    // Always save as hero.jpg so frontend can reference predictably
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, 'hero' + ext);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB limit
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|webp|gif/i;
    if (allowed.test(path.extname(file.originalname)) && allowed.test(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed (jpeg, jpg, png, webp, gif)'));
    }
  }
});

/* ── ROUTES ── */

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', project: 'Alpha Wellness Project', timestamp: new Date().toISOString() });
});

// GET current hero image URL
app.get('/api/hero-image', (req, res) => {
  const extensions = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
  let found = null;
  for (const ext of extensions) {
    const filePath = path.join(imagesDir, `hero.${ext}`);
    if (fs.existsSync(filePath)) { found = `/images/hero.${ext}`; break; }
  }
  res.json({ url: found });
});

// POST upload hero image
app.post('/api/upload-image', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No file received.' });
  const url = `/images/${req.file.filename}`;
  res.json({ success: true, message: 'Hero image updated successfully.', url, filename: req.file.filename });
});

// Multer error handler
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError || err.message) {
    return res.status(400).json({ success: false, message: err.message });
  }
  next(err);
});

// Catch-all: serve index.html for any unmatched route
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

/* ── START SERVER ── */
app.listen(PORT, () => {
  console.log(`\n🔥 Alpha Wellness Project server running`);
  console.log(`   → http://localhost:${PORT}`);
  console.log(`   → Image upload: POST /api/upload-image`);
  console.log(`   → Hero image:   GET  /api/hero-image\n`);
});
