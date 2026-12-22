const User = require('../models/User');
const { getDashboardPathByRole } = require('../utils/helpers');

async function attachUser(req, res, next) {
  res.locals.currentUser = null;
  if (!req.session || !req.session.userId) {
    return next();
  }

  try {
    const user = await User.findById(req.session.userId)
      .select('-passwordHash -resetTokenHash -resetExpires')
      .lean();

    if (!user || !user.isActive) {
      req.session.destroy(() => {});
      return next();
    }

    req.user = user;
    res.locals.currentUser = user;
    res.locals.dashboardPath = getDashboardPathByRole(user.role);
    return next();
  } catch (err) {
    return next(err);
  }
}

function requireAuth(req, res, next) {
  if (!req.user) {
    req.flash('error', 'Please log in to continue.');
    return res.redirect('/login');
  }
  return next();
}

function redirectIfAuthenticated(req, res, next) {
  if (req.user) {
    return res.redirect(getDashboardPathByRole(req.user.role));
  }
  return next();
}

module.exports = {
  attachUser,
  requireAuth,
  redirectIfAuthenticated,
};
