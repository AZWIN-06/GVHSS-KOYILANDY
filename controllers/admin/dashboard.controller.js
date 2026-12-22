const Student = require('../../models/Student');
const Faculty = require('../../models/Faculty');
const ClassRoom = require('../../models/ClassRoom');
const ChangeRequest = require('../../models/ChangeRequest');
const Event = require('../../models/Event');
const Slide = require('../../models/Slide');
const { REQUEST_STATUS } = require('../../utils/constants');

async function getDashboard(req, res, next) {
  try {
    const [
      studentCount,
      facultyCount,
      classCount,
      pendingRequestsCount,
      publishedEventsCount,
      activeSlidesCount,
      recentRequests,
      upcomingEvents,
    ] = await Promise.all([
      Student.countDocuments(),
      Faculty.countDocuments(),
      ClassRoom.countDocuments(),
      ChangeRequest.countDocuments({ status: REQUEST_STATUS.PENDING }),
      Event.countDocuments({ isPublished: true }),
      Slide.countDocuments({ isActive: true }),
      ChangeRequest.find({ status: REQUEST_STATUS.PENDING })
        .populate('requesterId', 'name email')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Event.find({ dateTime: { $gte: new Date() } })
        .sort({ dateTime: 1 })
        .limit(5)
        .lean(),
    ]);

    res.render('admin/dashboard', {
      title: 'Admin Dashboard',
      stats: {
        studentCount,
        facultyCount,
        classCount,
        pendingRequestsCount,
        publishedEventsCount,
        activeSlidesCount,
      },
      recentRequests,
      upcomingEvents,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDashboard,
};
