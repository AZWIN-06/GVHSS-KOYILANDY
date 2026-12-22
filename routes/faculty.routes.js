const express = require('express');
const router = express.Router();

const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/role');
const { requireClassTeacher } = require('../middleware/classTeacher');
const { facultyChangeRequestValidation } = require('../utils/validators');

const profileCtrl = require('../controllers/faculty/profile.controller');
const timetableCtrl = require('../controllers/faculty/timetable.controller');
const attendanceCtrl = require('../controllers/faculty/attendance.controller');
const requestCtrl = require('../controllers/faculty/request.controller');

router.use(requireAuth, requireRole('faculty'));

router.get('/', (req, res) => res.redirect('/faculty/dashboard'));
router.get('/dashboard', profileCtrl.getDashboard);
router.get('/profile', profileCtrl.getProfile);
router.get('/timetable', timetableCtrl.getTimetable);

router.get('/attendance/:classId', requireClassTeacher, attendanceCtrl.renderAttendanceSheet);
router.post('/attendance/:classId', requireClassTeacher, attendanceCtrl.saveAttendance);

router.get('/requests', requestCtrl.listRequests);
router.get('/requests/new', requestCtrl.renderNewRequest);
router.post('/requests/new', facultyChangeRequestValidation, requestCtrl.createRequest);
router.post('/requests', facultyChangeRequestValidation, requestCtrl.createRequest);

module.exports = router;
