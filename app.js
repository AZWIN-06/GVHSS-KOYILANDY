const path = require('path');
const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const flash = require('connect-flash');
const helmet = require('helmet');
const methodOverride = require('method-override');
const morgan = require('morgan');

const { attachUser } = require('./middleware/auth');
const { ensureCsrfToken, globalCsrfProtection } = require('./middleware/csrf');
const { notFoundHandler, errorHandler } = require('./middleware/error');
const helpers = require('./utils/helpers');
const constants = require('./utils/constants');
const { getSiteSettings } = require('./services/siteSettings.service');
const UploadedFile = require('./models/UploadedFile');

const indexRoutes = require('./routes/index.routes');
const authRoutes = require('./routes/auth.routes');
const adminRoutes = require('./routes/admin.routes');
const facultyRoutes = require('./routes/faculty.routes');
const studentRoutes = require('./routes/student.routes');

const app = express();

// Trust proxy when behind nginx/render/heroku in production
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// Security headers (allow cross-origin loading of public favicons/OG images by search engines & previews)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https://res.cloudinary.com'],
        scriptSrc: ["'self'", "'unsafe-inline'"],
      },
    },
  })
);

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout', 'layouts/main');

// Body parsers & static assets
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(express.json({ limit: '2mb' }));
app.use(methodOverride('_method'));
// Serve real multi-size ICO favicon with cache headers before express.static
app.get('/favicon.ico', (req, res) => {
  res.type('image/x-icon');
  res.setHeader('Cache-Control', 'public, max-age=604800');
  res.sendFile(path.join(__dirname, 'public', 'favicon.ico'));
});

app.use(express.static(path.join(__dirname, 'public')));

// Serve persistent MongoDB-backed uploaded images when not present on disk
app.get('/uploads/:subdir/:filename', async (req, res, next) => {
  try {
    const subdir = String(req.params.subdir || '').replace(/[^a-z0-9_-]/gi, '');
    const filename = path.basename(String(req.params.filename || ''));
    if (!subdir || !filename) return next();
    const key = `/uploads/${subdir}/${filename}`;
    const doc = await UploadedFile.findOne({ key }).select('contentType data').lean();
    if (!doc || !doc.data) return next();
    const buf = Buffer.isBuffer(doc.data) ? doc.data : Buffer.from(doc.data.buffer || doc.data);
    res.type(doc.contentType || 'application/octet-stream');
    res.setHeader('Cache-Control', 'public, max-age=604800');
    return res.send(buf);
  } catch (err) {
    return next();
  }
});

// Lightweight health check for cloud hosts (Render) — bypasses session/DB overhead
app.get('/healthz', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Session configuration
const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/gvhss_koyilandy';
const sessionConfig = {
  name: 'gvhss.sid',
  secret: process.env.SESSION_SECRET || 'dev-only-secret-change-me',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 1000 * 60 * 60 * 24, // 24 hours
  },
};

if (process.env.NODE_ENV !== 'test') {
  sessionConfig.store = MongoStore.create({
    mongoUrl: mongoUri,
    collectionName: 'sessions',
    ttl: 60 * 60 * 24,
  });
}

app.use(session(sessionConfig));
app.use(flash());

// Template globals
app.use(async (req, res, next) => {
  res.locals.currentPath = req.path;
  res.locals.currentUser = null;
  res.locals.csrfToken = '';
  res.locals.flashSuccess = req.flash('success');
  res.locals.flashError = req.flash('error');
  res.locals.flashInfo = req.flash('info');
  res.locals.helpers = helpers;
  res.locals.constants = constants;
  res.locals.schoolName = 'GVHSS Koyilandy';
  res.locals.dashboardPath = '/';
  try {
    const siteSettings = await getSiteSettings();
    res.locals.siteSettings = siteSettings;
    res.locals.schoolName = siteSettings.schoolName || 'GVHSS Koyilandy';
  } catch (err) {
    console.warn('[Globals] SiteSettings load failed:', err.message);
    res.locals.siteSettings = {};
  }

  const baseUrl = helpers.getBaseUrl(req);
  res.locals.baseUrl = baseUrl;
  res.locals.canonicalUrl = `${baseUrl}${req.path === '/' ? '' : req.path}`;
  res.locals.googleSiteVerification = process.env.GOOGLE_SITE_VERIFICATION || '';
  res.locals.isPrivatePage = /^\/(admin|faculty|student|login|logout|forgot-password|reset-password)(\/|$)/.test(
    req.path
  );
  next();
});

app.use(ensureCsrfToken);
app.use(attachUser);
app.use(globalCsrfProtection);

// Routes
app.use('/', indexRoutes);
app.use('/', authRoutes);
app.use('/admin', adminRoutes);
app.use('/faculty', facultyRoutes);
app.use('/student', studentRoutes);

// 404 & Error handlers
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
