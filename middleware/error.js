function notFoundHandler(req, res) {
  res.status(404).render('errors/404', {
    title: 'Page Not Found',
    message: `We could not find "${req.originalUrl}".`,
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
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
