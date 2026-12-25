const helpers = require('../utils/helpers');
const constants = require('../utils/constants');

function ensureErrorLocals(req, res) {
  if (typeof res.locals.currentUser === 'undefined') res.locals.currentUser = null;
  if (typeof res.locals.dashboardPath === 'undefined') res.locals.dashboardPath = '/';
  if (typeof res.locals.currentPath === 'undefined') res.locals.currentPath = req.path || '/';
  if (typeof res.locals.csrfToken === 'undefined') res.locals.csrfToken = '';
  if (typeof res.locals.flashSuccess === 'undefined') res.locals.flashSuccess = [];
  if (typeof res.locals.flashError === 'undefined') res.locals.flashError = [];
  if (typeof res.locals.flashInfo === 'undefined') res.locals.flashInfo = [];
  if (typeof res.locals.helpers === 'undefined') res.locals.helpers = helpers;
  if (typeof res.locals.constants === 'undefined') res.locals.constants = constants;
  if (typeof res.locals.siteSettings === 'undefined') res.locals.siteSettings = {};
  if (typeof res.locals.schoolName === 'undefined') res.locals.schoolName = 'GVHSS Koyilandy';
  res.locals.isPrivatePage = true;
}

function notFoundHandler(req, res) {
  ensureErrorLocals(req, res);
  res.status(404).render('errors/404', {
    title: 'Page Not Found',
    message: `We could not find "${req.originalUrl}".`,
    isPrivatePage: true,
  });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || (err.name === 'CastError' ? 404 : 500);

  if (statusCode >= 500) {
    console.error('[Server Error]', err);
  }

  if (res.headersSent) {
    return next(err);
  }

  ensureErrorLocals(req, res);

  const isDev = process.env.NODE_ENV !== 'production';
  const message =
    statusCode === 404
      ? 'The requested record or page was not found.'
      : isDev
        ? err.message
        : 'Something went wrong on our end. Please try again later.';

  return res.status(statusCode).render(statusCode === 404 ? 'errors/404' : 'errors/500', {
    title: statusCode === 404 ? 'Not Found' : 'Server Error',
    message,
    stack: isDev ? err.stack : null,
    isPrivatePage: true,
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
