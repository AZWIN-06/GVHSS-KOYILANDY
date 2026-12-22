const Faculty = require('../../models/Faculty');
const Timetable = require('../../models/Timetable');
const ChangeRequest = require('../../models/ChangeRequest');
const Student = require('../../models/Student');
const Event = require('../../models/Event');
const { REQUEST_STATUS, DAYS } = require('../../utils/constants');

async function getDashboard(req, res, next) {
  try {
    const faculty = await Faculty.findById(req.user.refId)
      .populate('classTeacherOf', 'standard division academicYear')
      .lean();

    if (!faculty) {
      return res.status(404).render('errors/404', {
        title: 'Profile Not Found',
        message: 'No faculty profile is linked to this login account.',
      });
    }

    const todayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date().getDay()];
    const activeDay = DAYS.includes(todayName) ? todayName : 'Monday';

    const [
      todaySchedule,
      totalClassesCount,
      classStudentCount,
      pendingRequestsCount,
      upcomingEvents,
    ] = await Promise.all([
      Timetable.find({ faculty: faculty._id, day: activeDay })
        .populate('class', 'standard division')
        .sort({ period: 1 })
        .lean(),
      Timetable.countDocuments({ faculty: faculty._id }),
      faculty.classTeacherOf
        ? Student.countDocuments({ class: faculty.classTeacherOf._id })
        : Promise.resolve(0),
      ChangeRequest.countDocuments({ requesterUser: req.user._id, status: REQUEST_STATUS.PENDING }),
      Event.find({ isPublished: true, dateTime: { $gte: new Date() } }).sort({ dateTime: 1 }).limit(4).lean(),
    ]);

    return res.render('faculty/dashboard', {
      title: 'Faculty Dashboard',
      faculty,
      activeDay,
      todaySchedule,
      totalClassesCount,
      classStudentCount,
      pendingRequestsCount,
      upcomingEvents,
    });
  } catch (err) {
    return next(err);
  }
}

async function getProfile(req, res, next) {
  try {
    const faculty = await Faculty.findById(req.user.refId)
      .populate('classTeacherOf', 'standard division academicYear')
      .lean();

    if (!faculty) {
      return res.status(404).render('errors/404', {
        title: 'Profile Not Found',
        message: 'No faculty profile is linked to this login account.',
      });
    }

    return res.render('faculty/profile', {
      title: 'My Profile',
      faculty,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDashboard,
  getProfile,
};
