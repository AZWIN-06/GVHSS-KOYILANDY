const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();

const authController = require('../controllers/auth.controller');
const { redirectIfAuthenticated, requireAuth } = require('../middleware/auth');
const {
  loginValidation,
  forgotPasswordValidation,
  resetPasswordValidation,
} = require('../utils/validators');

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Too many authentication attempts. Please try again after 15 minutes.',
});

const resetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Too many password reset requests. Please try again after 15 minutes.',
});

router.get('/login', redirectIfAuthenticated, authController.renderLogin);
router.post('/login', authLimiter, loginValidation, authController.handleLogin);

router.post('/logout', requireAuth, authController.handleLogout);

router.get('/forgot-password', redirectIfAuthenticated, authController.renderForgotPassword);
router.post('/forgot-password', resetLimiter, forgotPasswordValidation, authController.handleForgotPassword);

router.get('/reset-password/:token', authController.renderResetPassword);
router.post('/reset-password/:token', resetLimiter, resetPasswordValidation, authController.handleResetPassword);

module.exports = router;
