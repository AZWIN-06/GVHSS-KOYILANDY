function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      req.flash('error', 'Please log in to continue.');
      return res.redirect('/login');
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).render('errors/403', {
        title: 'Access Denied',
        message: 'You do not have permission to view this page.',
      });
    }

    return next();
  };
}

module.exports = {
  requireRole,
};
