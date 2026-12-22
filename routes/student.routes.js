const express = require('express');
const router = express.Router();

const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/role');
const { studentChangeRequestValidation } = require('../utils/validators');

const profileCtrl = require('../controllers/student/profile.controller');
const attendanceCtrl = require('../controllers/student/attendance.controller');
const requestCtrl = require('../controllers/student/request.controller');

router.use(requireAuth, requireRole('student'));

router.get('/', (req, res) => res.redirect('/student/dashboard'));
router.get('/dashboard', profileCtrl.getDashboard);
router.get('/profile', profileCtrl.getProfile);
router.get('/attendance', attendanceCtrl.getAttendance);

router.get('/requests', requestCtrl.listRequests);
router.get('/requests/new', requestCtrl.renderNewRequest);
router.post('/requests/new', studentChangeRequestValidation, requestCtrl.createRequest);
router.post('/requests', studentChangeRequestValidation, requestCtrl.createRequest);

module.exports = router;
