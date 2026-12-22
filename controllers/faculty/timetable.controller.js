const Faculty = require('../../models/Faculty');
const Timetable = require('../../models/Timetable');
const { DAYS, PERIODS } = require('../../utils/constants');

async function getTimetable(req, res, next) {
  try {
    const faculty = await Faculty.findById(req.user.refId).lean();
    if (!faculty) {
      return res.status(404).render('errors/404', {
        title: 'Profile Not Found',
        message: 'Faculty profile not found.',
      });
    }

    const entries = await Timetable.find({ faculty: faculty._id })
      .populate('class', 'standard division academicYear')
      .lean();

    const grid = {};
    for (const day of DAYS) {
      grid[day] = {};
      for (const p of PERIODS) {
        grid[day][p.number] = null;
      }
    }
    for (const entry of entries) {
      if (grid[entry.day]) {
        grid[entry.day][entry.period] = entry;
      }
    }

    return res.render('faculty/timetable', {
      title: 'My Timetable',
      faculty,
      days: DAYS,
      periods: PERIODS,
      grid,
      totalPeriods: entries.length,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getTimetable,
};
