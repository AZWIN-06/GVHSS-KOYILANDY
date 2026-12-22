const Student = require('../../models/Student');
const ChangeRequest = require('../../models/ChangeRequest');
const Event = require('../../models/Event');
const { getStudentAttendanceSummary } = require('../../services/attendance.service');
const { REQUEST_STATUS } = require('../../utils/constants');

async function getDashboard(req, res, next) {
  try {
    const student = await Student.findById(req.user.refId)
      .populate({
        path: 'class',
        populate: { path: 'classTeacher', select: 'name email phone' },
      })
      .lean();

    if (!student) {
      return res.status(404).render('errors/404', {
        title: 'Profile Not Found',
        message: 'No student profile is linked to this login account.',
      });
    }

    const [attendanceSummary, pendingRequestsCount, recentRequests, upcomingEvents] = await Promise.all([
      getStudentAttendanceSummary(student._id),
      ChangeRequest.countDocuments({ requesterUser: req.user._id, status: REQUEST_STATUS.PENDING }),
      ChangeRequest.find({ requesterUser: req.user._id }).sort({ createdAt: -1 }).limit(5).lean(),
      Event.find({ isPublished: true, dateTime: { $gte: new Date() } }).sort({ dateTime: 1 }).limit(4).lean(),
    ]);

    return res.render('student/dashboard', {
      title: 'Student Dashboard',
      student,
      attendanceSummary,
      pendingRequestsCount,
      recentRequests,
      upcomingEvents,
    });
  } catch (err) {
    return next(err);
  }
}

async function getProfile(req, res, next) {
  try {
    const student = await Student.findById(req.user.refId)
      .populate({
        path: 'class',
        populate: { path: 'classTeacher', select: 'name email phone' },
      })
      .lean();

    if (!student) {
      return res.status(404).render('errors/404', {
        title: 'Profile Not Found',
        message: 'No student profile is linked to this login account.',
      });
    }

    return res.render('student/profile', {
      title: 'My Profile',
      student,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDashboard,
  getProfile,
};
