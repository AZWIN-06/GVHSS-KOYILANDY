const { validationResult } = require('express-validator');
const User = require('../models/User');
const {
  comparePassword,
  findUserByValidToken,
  resetUserPassword,
  sendPasswordResetEmail,
} = require('../services/password.service');
const { getBaseUrl, getDashboardPathByRole } = require('../utils/helpers');

function renderLogin(req, res) {
  res.render('auth/login', {
    title: 'Portal Login',
    email: '',
    errors: [],
  });
}

async function handleLogin(req, res, next) {
  try {
    const errors = validationResult(req);
    const { email, password } = req.body;

    if (!errors.isEmpty()) {
      return res.status(400).render('auth/login', {
        title: 'Portal Login',
        email: email || '',
        errors: errors.array(),
      });
    }

    const user = await User.findOne({ email: String(email).toLowerCase() });
    if (!user || !user.isActive) {
      return res.status(401).render('auth/login', {
        title: 'Portal Login',
        email,
        errors: [{ msg: 'Invalid email or password.' }],
      });
    }

    if (!user.passwordHash) {
      return res.status(401).render('auth/login', {
        title: 'Portal Login',
        email,
        errors: [{ msg: 'Account setup is pending. Please use the set-password link sent to your email or click Forgot Password.' }],
      });
    }

    const valid = await comparePassword(password, user.passwordHash);
    if (!valid) {
      return res.status(401).render('auth/login', {
        title: 'Portal Login',
        email,
        errors: [{ msg: 'Invalid email or password.' }],
      });
    }

    user.lastLoginAt = new Date();
    await user.save();

    // Regenerate session ID on login to prevent session fixation
    return req.session.regenerate((err) => {
      if (err) return next(err);
      req.session.userId = user._id;
      req.flash('success', 'Welcome back! You have signed in successfully.');
      return res.redirect(getDashboardPathByRole(user.role));
    });
  } catch (err) {
    return next(err);
  }
}

function handleLogout(req, res, next) {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('gvhss.sid');
    return res.redirect('/login');
  });
}

function renderForgotPassword(req, res) {
  res.render('auth/forgot-password', {
    title: 'Forgot Password',
    email: '',
    errors: [],
    submitted: false,
  });
}

async function handleForgotPassword(req, res, next) {
  try {
    const errors = validationResult(req);
    const { email } = req.body;

    if (!errors.isEmpty()) {
      return res.status(400).render('auth/forgot-password', {
        title: 'Forgot Password',
        email: email || '',
        errors: errors.array(),
        submitted: false,
      });
    }

    const user = await User.findOne({
      email: String(email).toLowerCase(),
      isActive: true,
    });

    if (user) {
      try {
        await sendPasswordResetEmail(user, getBaseUrl(req));
      } catch (mailErr) {
        console.error('[Auth] Error sending reset email:', mailErr.message);
      }
    }

    // Always show neutral success message to avoid account enumeration
    return res.render('auth/forgot-password', {
      title: 'Forgot Password',
      email: '',
      errors: [],
      submitted: true,
    });
  } catch (err) {
    return next(err);
  }
}

async function renderResetPassword(req, res, next) {
  try {
    const { token } = req.params;
    const user = await findUserByValidToken(token);

    if (!user) {
      return res.status(400).render('auth/reset-password', {
        title: 'Reset Link Invalid',
        token: '',
        validToken: false,
        errors: [],
      });
    }

    return res.render('auth/reset-password', {
      title: 'Set New Password',
      token,
      validToken: true,
      email: user.email,
      errors: [],
    });
  } catch (err) {
    return next(err);
  }
}

async function handleResetPassword(req, res, next) {
  try {
    const { token } = req.params;
    const user = await findUserByValidToken(token);

    if (!user) {
      return res.status(400).render('auth/reset-password', {
        title: 'Reset Link Invalid',
        token: '',
        validToken: false,
        errors: [],
      });
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).render('auth/reset-password', {
        title: 'Set New Password',
        token,
        validToken: true,
        email: user.email,
        errors: errors.array(),
      });
    }

    await resetUserPassword(user, req.body.password);
    req.flash('success', 'Your password has been updated. Please sign in with your new password.');
    return res.redirect('/login');
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  renderLogin,
  handleLogin,
  handleLogout,
  renderForgotPassword,
  handleForgotPassword,
  renderResetPassword,
  handleResetPassword,
};
