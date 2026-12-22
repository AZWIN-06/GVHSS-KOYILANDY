const Student = require('../../models/Student');
const { getStudentAttendanceSummary } = require('../../services/attendance.service');
const { normalizeDateUTC } = require('../../utils/helpers');

async function getAttendance(req, res, next) {
  try {
    const student = await Student.findById(req.user.refId)
      .populate('class', 'standard division academicYear')
      .lean();

    if (!student) {
      return res.status(404).render('errors/404', {
        title: 'Profile Not Found',
        message: 'No student profile is linked to this login account.',
      });
    }

    const fromStr = req.query.from || '';
    const toStr = req.query.to || '';
    const options = {};
    if (fromStr) options.fromDate = normalizeDateUTC(fromStr);
    if (toStr) options.toDate = normalizeDateUTC(toStr);

    const summary = await getStudentAttendanceSummary(student._id, options);

    return res.render('student/attendance', {
      title: 'My Attendance',
      student,
      summary,
      filters: { from: fromStr, to: toStr },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getAttendance,
};
