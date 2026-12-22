const crypto = require('crypto');
const fs = require('fs');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function ensureCsrfToken(req, res, next) {
  if (req.session) {
    if (!req.session.csrfToken) {
      req.session.csrfToken = crypto.randomBytes(32).toString('hex');
    }
    res.locals.csrfToken = req.session.csrfToken;
  } else {
    res.locals.csrfToken = '';
  }
  next();
}

function tokensMatch(expected, received) {
  if (!expected || !received || typeof received !== 'string') return false;
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(received, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function checkCsrf(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  const expected = req.session && req.session.csrfToken;
  const received =
    (req.body && req.body._csrf) ||
    req.get('x-csrf-token') ||
    req.query._csrf;

  if (!tokensMatch(expected, received)) {
    if (req.file && req.file.path) {
      fs.unlink(req.file.path, () => {});
    }
    if (req.xhr || req.accepts('json') === 'json' && !req.accepts('html')) {
      return res.status(403).json({ error: 'Invalid or missing CSRF token.' });
    }
    return res.status(403).render('errors/403', {
      title: 'Security Check Failed',
      message: 'Invalid or expired form token. Please go back, refresh the page, and try again.',
    });
  }

  return next();
}

// Global middleware: defers multipart/form-data so multer can parse body fields first.
// Every multipart route MUST explicitly call checkCsrf right after its multer middleware.
function globalCsrfProtection(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();
  if (req.is('multipart/form-data')) {
    return next();
  }
  return checkCsrf(req, res, next);
}

module.exports = {
  ensureCsrfToken,
  checkCsrf,
  globalCsrfProtection,
};
