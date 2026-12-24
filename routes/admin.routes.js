const express = require('express');
const router = express.Router();

const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/role');
const { checkCsrf } = require('../middleware/csrf');
const {
  uploadProfilePhoto,
  uploadEventImage,
  uploadSlideImage,
  uploadSiteImage,
  handleUploadSingle,
  handleUploadArray,
  finalizeUpload,
  finalizeUploadMultiple,
} = require('../middleware/upload');
const {
  studentValidation,
  facultyValidation,
  classValidation,
  eventValidation,
  slideValidation,
  timetableEntryValidation,
  requestReviewValidation,
} = require('../utils/validators');

const dashboardCtrl = require('../controllers/admin/dashboard.controller');
const studentCtrl = require('../controllers/admin/student.controller');
const facultyCtrl = require('../controllers/admin/faculty.controller');
const classCtrl = require('../controllers/admin/class.controller');
const requestCtrl = require('../controllers/admin/request.controller');
const eventCtrl = require('../controllers/admin/event.controller');
const slideCtrl = require('../controllers/admin/slide.controller');
const timetableCtrl = require('../controllers/admin/timetable.controller');
const siteSettingsCtrl = require('../controllers/admin/siteSettings.controller');

router.use(requireAuth, requireRole('admin'));

// Dashboard
router.get('/', (req, res) => res.redirect('/admin/dashboard'));
router.get('/dashboard', dashboardCtrl.getDashboard);

// Students CRUD
router.get('/students', studentCtrl.listStudents);
router.get('/students/new', studentCtrl.renderNewStudent);
router.post(
  '/students',
  handleUploadSingle(uploadProfilePhoto, 'photo', '/admin/students/new'),
  checkCsrf,
  finalizeUpload('photos', '/admin/students/new'),
  studentValidation,
  studentCtrl.createStudent
);
router.get('/students/:id/edit', studentCtrl.renderEditStudent);
router.post(
  '/students/:id',
  handleUploadSingle(uploadProfilePhoto, 'photo', '/admin/students'),
  checkCsrf,
  finalizeUpload('photos', '/admin/students'),
  studentValidation,
  studentCtrl.updateStudent
);
router.put(
  '/students/:id',
  handleUploadSingle(uploadProfilePhoto, 'photo', '/admin/students'),
  checkCsrf,
  finalizeUpload('photos', '/admin/students'),
  studentValidation,
  studentCtrl.updateStudent
);
router.post('/students/:id/resend-invite', studentCtrl.resendStudentInvite);
router.post('/students/:id/delete', studentCtrl.deleteStudent);
router.delete('/students/:id', studentCtrl.deleteStudent);

// Faculty CRUD
router.get('/faculty', facultyCtrl.listFaculty);
router.get('/faculty/new', facultyCtrl.renderNewFaculty);
router.post(
  '/faculty',
  handleUploadSingle(uploadProfilePhoto, 'photo', '/admin/faculty/new'),
  checkCsrf,
  finalizeUpload('photos', '/admin/faculty/new'),
  facultyValidation,
  facultyCtrl.createFaculty
);
router.get('/faculty/:id/edit', facultyCtrl.renderEditFaculty);
router.post(
  '/faculty/:id',
  handleUploadSingle(uploadProfilePhoto, 'photo', '/admin/faculty'),
  checkCsrf,
  finalizeUpload('photos', '/admin/faculty'),
  facultyValidation,
  facultyCtrl.updateFaculty
);
router.put(
  '/faculty/:id',
  handleUploadSingle(uploadProfilePhoto, 'photo', '/admin/faculty'),
  checkCsrf,
  finalizeUpload('photos', '/admin/faculty'),
  facultyValidation,
  facultyCtrl.updateFaculty
);
router.post('/faculty/:id/resend-invite', facultyCtrl.resendFacultyInvite);
router.post('/faculty/:id/delete', facultyCtrl.deleteFaculty);
router.delete('/faculty/:id', facultyCtrl.deleteFaculty);

// Classes CRUD
router.get('/classes', classCtrl.listClasses);
router.get('/classes/new', classCtrl.renderNewClass);
router.post('/classes', classValidation, classCtrl.createClass);
router.get('/classes/:id/edit', classCtrl.renderEditClass);
router.post('/classes/:id', classValidation, classCtrl.updateClass);
router.put('/classes/:id', classValidation, classCtrl.updateClass);
router.post('/classes/:id/delete', classCtrl.deleteClass);
router.delete('/classes/:id', classCtrl.deleteClass);

// Change Requests
router.get('/requests', requestCtrl.listRequests);
router.get('/requests/:id', requestCtrl.showRequest);
router.post('/requests/:id', requestReviewValidation, requestCtrl.reviewRequest);

// Events CRUD
router.get('/events', eventCtrl.listEvents);
router.get('/events/new', eventCtrl.renderNewEvent);
router.post(
  '/events',
  handleUploadSingle(uploadEventImage, 'image', '/admin/events/new'),
  checkCsrf,
  finalizeUpload('events', '/admin/events/new'),
  eventValidation,
  eventCtrl.createEvent
);
router.get('/events/:id/edit', eventCtrl.renderEditEvent);
router.post(
  '/events/:id',
  handleUploadSingle(uploadEventImage, 'image', '/admin/events'),
  checkCsrf,
  finalizeUpload('events', '/admin/events'),
  eventValidation,
  eventCtrl.updateEvent
);
router.put(
  '/events/:id',
  handleUploadSingle(uploadEventImage, 'image', '/admin/events'),
  checkCsrf,
  finalizeUpload('events', '/admin/events'),
  eventValidation,
  eventCtrl.updateEvent
);
router.post('/events/:id/delete', eventCtrl.deleteEvent);
router.delete('/events/:id', eventCtrl.deleteEvent);

// Slides CRUD
router.get('/slides', slideCtrl.listSlides);
router.get('/slides/new', slideCtrl.renderNewSlide);
router.post(
  '/slides',
  handleUploadSingle(uploadSlideImage, 'image', '/admin/slides/new'),
  checkCsrf,
  finalizeUpload('slides', '/admin/slides/new'),
  slideValidation,
  slideCtrl.createSlide
);
router.get('/slides/:id/edit', slideCtrl.renderEditSlide);
router.post(
  '/slides/:id',
  handleUploadSingle(uploadSlideImage, 'image', '/admin/slides'),
  checkCsrf,
  finalizeUpload('slides', '/admin/slides'),
  slideValidation,
  slideCtrl.updateSlide
);
router.put(
  '/slides/:id',
  handleUploadSingle(uploadSlideImage, 'image', '/admin/slides'),
  checkCsrf,
  finalizeUpload('slides', '/admin/slides'),
  slideValidation,
  slideCtrl.updateSlide
);
router.post('/slides/:id/delete', slideCtrl.deleteSlide);
router.delete('/slides/:id', slideCtrl.deleteSlide);

// Timetable
router.get('/timetable', timetableCtrl.index);
router.get('/timetable/faculty/:id', timetableCtrl.viewFacultyTimetable);
router.post('/timetable/faculty/:id', timetableEntryValidation, timetableCtrl.upsertTimetableEntry);
router.post('/timetable/faculty/:id/entry/:entryId/delete', timetableCtrl.deleteTimetableEntry);

// Public Website Settings (Full CRUD for Hero, Courses, About, Principals, Contact & Footer)
router.get('/site-settings', siteSettingsCtrl.renderSettings);
router.post(
  '/site-settings/hero',
  handleUploadSingle(uploadSiteImage, 'image', '/admin/site-settings?tab=hero'),
  checkCsrf,
  finalizeUpload('site', '/admin/site-settings?tab=hero'),
  siteSettingsCtrl.updateHero
);
router.post('/site-settings/about', siteSettingsCtrl.updateAbout);
router.post('/site-settings/contact', siteSettingsCtrl.updateContactAndFooter);

router.post(
  '/site-settings/courses',
  handleUploadArray(uploadSiteImage, 'images', 10, '/admin/site-settings?tab=courses'),
  checkCsrf,
  finalizeUploadMultiple('site', '/admin/site-settings?tab=courses'),
  siteSettingsCtrl.createCourse
);
router.post(
  '/site-settings/courses/:courseId',
  handleUploadArray(uploadSiteImage, 'images', 10, '/admin/site-settings?tab=courses'),
  checkCsrf,
  finalizeUploadMultiple('site', '/admin/site-settings?tab=courses'),
  siteSettingsCtrl.updateCourse
);
router.post('/site-settings/courses/:courseId/images/delete', siteSettingsCtrl.deleteCourseImage);
router.post('/site-settings/courses/:courseId/delete', siteSettingsCtrl.deleteCourse);

router.post('/site-settings/pillars', siteSettingsCtrl.createPillar);
router.post('/site-settings/pillars/:pillarId', siteSettingsCtrl.updatePillar);
router.post('/site-settings/pillars/:pillarId/delete', siteSettingsCtrl.deletePillar);

router.post(
  '/site-settings/principals',
  handleUploadSingle(uploadSiteImage, 'photo', '/admin/site-settings?tab=principals'),
  checkCsrf,
  finalizeUpload('site', '/admin/site-settings?tab=principals'),
  siteSettingsCtrl.createPrincipal
);
router.post(
  '/site-settings/principals/:principalId',
  handleUploadSingle(uploadSiteImage, 'photo', '/admin/site-settings?tab=principals'),
  checkCsrf,
  finalizeUpload('site', '/admin/site-settings?tab=principals'),
  siteSettingsCtrl.updatePrincipal
);
router.post('/site-settings/principals/:principalId/delete', siteSettingsCtrl.deletePrincipal);

router.post(
  '/site-settings/clubs',
  handleUploadSingle(uploadSiteImage, 'image', '/admin/site-settings?tab=clubs'),
  checkCsrf,
  finalizeUpload('site', '/admin/site-settings?tab=clubs'),
  siteSettingsCtrl.createClub
);
router.post(
  '/site-settings/clubs/:clubId',
  handleUploadSingle(uploadSiteImage, 'image', '/admin/site-settings?tab=clubs'),
  checkCsrf,
  finalizeUpload('site', '/admin/site-settings?tab=clubs'),
  siteSettingsCtrl.updateClub
);
router.post('/site-settings/clubs/:clubId/delete', siteSettingsCtrl.deleteClub);

router.post(
  '/site-settings/officials',
  handleUploadSingle(uploadSiteImage, 'photo', '/admin/site-settings?tab=officials'),
  checkCsrf,
  finalizeUpload('site', '/admin/site-settings?tab=officials'),
  siteSettingsCtrl.createOfficial
);
router.post(
  '/site-settings/officials/:officialId',
  handleUploadSingle(uploadSiteImage, 'photo', '/admin/site-settings?tab=officials'),
  checkCsrf,
  finalizeUpload('site', '/admin/site-settings?tab=officials'),
  siteSettingsCtrl.updateOfficial
);
router.post('/site-settings/officials/:officialId/delete', siteSettingsCtrl.deleteOfficial);

router.post(
  '/site-settings/developers',
  handleUploadSingle(uploadSiteImage, 'photo', '/admin/site-settings?tab=developers'),
  checkCsrf,
  finalizeUpload('site', '/admin/site-settings?tab=developers'),
  siteSettingsCtrl.createDeveloper
);
router.post(
  '/site-settings/developers/:developerId',
  handleUploadSingle(uploadSiteImage, 'photo', '/admin/site-settings?tab=developers'),
  checkCsrf,
  finalizeUpload('site', '/admin/site-settings?tab=developers'),
  siteSettingsCtrl.updateDeveloper
);
router.post('/site-settings/developers/:developerId/delete', siteSettingsCtrl.deleteDeveloper);

router.post(
  '/site-settings/facilities',
  handleUploadArray(uploadSiteImage, 'images', 10, '/admin/site-settings?tab=facilities'),
  checkCsrf,
  finalizeUploadMultiple('site', '/admin/site-settings?tab=facilities'),
  siteSettingsCtrl.createFacility
);
router.post(
  '/site-settings/facilities/:facilityId',
  handleUploadArray(uploadSiteImage, 'images', 10, '/admin/site-settings?tab=facilities'),
  checkCsrf,
  finalizeUploadMultiple('site', '/admin/site-settings?tab=facilities'),
  siteSettingsCtrl.updateFacility
);
router.post('/site-settings/facilities/:facilityId/images/delete', siteSettingsCtrl.deleteFacilityImage);
router.post('/site-settings/facilities/:facilityId/delete', siteSettingsCtrl.deleteFacility);

module.exports = router;
