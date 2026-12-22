const Faculty = require('../models/Faculty');
const ClassRoom = require('../models/ClassRoom');
const { isValidObjectId } = require('../utils/helpers');

async function requireClassTeacher(req, res, next) {
  try {
    if (!req.user || req.user.role !== 'faculty' || !req.user.refId) {
      return res.status(403).render('errors/403', {
        title: 'Access Denied',
        message: 'Only assigned class teachers can access attendance.',
      });
    }

    const { classId } = req.params;
    if (!isValidObjectId(classId)) {
      return res.status(404).render('errors/404', {
        title: 'Class Not Found',
        message: 'The requested class does not exist.',
      });
    }

    const [faculty, classRoom] = await Promise.all([
      Faculty.findById(req.user.refId).lean(),
      ClassRoom.findById(classId).lean(),
    ]);

    if (!faculty || !classRoom) {
      return res.status(404).render('errors/404', {
        title: 'Not Found',
        message: 'Faculty or class record not found.',
      });
    }

    const isAssignedOnFaculty = faculty.classTeacherOf && String(faculty.classTeacherOf) === String(classId);
    const isAssignedOnClass = classRoom.classTeacher && String(classRoom.classTeacher) === String(faculty._id);

    if (!isAssignedOnFaculty && !isAssignedOnClass) {
      return res.status(403).render('errors/403', {
        title: 'Access Denied',
        message: 'You are not the assigned class teacher for this class.',
      });
    }

    req.faculty = faculty;
    req.classRoom = classRoom;
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  requireClassTeacher,
};
