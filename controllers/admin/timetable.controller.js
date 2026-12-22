const { validationResult } = require('express-validator');
const Timetable = require('../../models/Timetable');
const Faculty = require('../../models/Faculty');
const ClassRoom = require('../../models/ClassRoom');
const { DAYS, PERIODS, WINGS, WING_CODES } = require('../../utils/constants');
const { isValidObjectId } = require('../../utils/helpers');

function parseTimeToMinutes(timeStr) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(timeStr || '').trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return hours * 60 + minutes;
}

function rangesOverlap(startA, endA, startB, endB) {
  return startA < endB && startB < endA;
}

async function index(req, res, next) {
  try {
    const requestedWing = String(req.query.wing || '').trim().toUpperCase();
    const activeWing = WING_CODES.includes(requestedWing)
      ? requestedWing
      : requestedWing === 'UNASSIGNED'
        ? 'UNASSIGNED'
        : 'HS';

    const [allFaculty, entryCounts] = await Promise.all([
      Faculty.find()
        .populate('classTeacherOf', 'standard division wing')
        .sort({ name: 1 })
        .lean(),
      Timetable.aggregate([
        { $group: { _id: '$faculty', count: { $sum: 1 } } },
      ]),
    ]);

    const countMap = new Map(entryCounts.map((e) => [String(e._id), e.count]));

    const grouped = { HS: [], HSS: [], VHSE: [], UNASSIGNED: [] };
    for (const f of allFaculty) {
      const enriched = {
        ...f,
        periodsAssigned: countMap.get(String(f._id)) || 0,
      };
      if (WING_CODES.includes(f.wing)) {
        grouped[f.wing].push(enriched);
      } else {
        grouped.UNASSIGNED.push(enriched);
      }
    }

    res.render('admin/timetable/index', {
      title: 'Timetable Management',
      wings: WINGS,
      activeWing,
      facultyList: grouped[activeWing] || [],
      wingCounts: {
        HS: grouped.HS.length,
        HSS: grouped.HSS.length,
        VHSE: grouped.VHSE.length,
        UNASSIGNED: grouped.UNASSIGNED.length,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function viewFacultyTimetable(req, res, next) {
  try {
    const facultyId = req.params.id;
    if (!isValidObjectId(facultyId)) {
      return res.status(404).render('errors/404', { title: 'Not Found', message: 'Invalid faculty ID.' });
    }

    const faculty = await Faculty.findById(facultyId)
      .populate('classTeacherOf', 'standard division wing')
      .lean();

    if (!faculty) {
      return res.status(404).render('errors/404', { title: 'Not Found', message: 'Faculty member not found.' });
    }

    // Strict wing separation: only show classes matching this faculty's wing
    const classQuery = WING_CODES.includes(faculty.wing) ? { wing: faculty.wing } : {};

    const [entries, classes] = await Promise.all([
      Timetable.find({ faculty: facultyId }).populate('class', 'standard division academicYear wing').lean(),
      ClassRoom.find(classQuery).sort({ academicYear: -1, standard: 1, division: 1 }).lean(),
    ]);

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

    return res.render('admin/timetable/faculty', {
      title: `Timetable — ${faculty.name}`,
      faculty,
      wings: WINGS,
      classes,
      days: DAYS,
      periods: PERIODS,
      grid,
      entries,
    });
  } catch (err) {
    return next(err);
  }
}

async function upsertTimetableEntry(req, res, next) {
  const facultyId = req.params.id;
  try {
    if (!isValidObjectId(facultyId)) {
      req.flash('error', 'Invalid faculty ID.');
      return res.redirect('/admin/timetable');
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      req.flash('error', errors.array().map((e) => e.msg).join(' '));
      return res.redirect(`/admin/timetable/faculty/${facultyId}`);
    }

    const { day, startTime, endTime, subject } = req.body;
    const period = Number(req.body.period);
    const classId = req.body.class;

    const [faculty, targetClass] = await Promise.all([
      Faculty.findById(facultyId).lean(),
      ClassRoom.findById(classId).lean(),
    ]);

    if (!faculty) {
      req.flash('error', 'Faculty member not found.');
      return res.redirect('/admin/timetable');
    }
    if (!targetClass) {
      req.flash('error', 'Selected class not found.');
      return res.redirect(`/admin/timetable/faculty/${facultyId}`);
    }

    // 1. Strict HS / HSS / VHSE wing separation check
    if (WING_CODES.includes(faculty.wing) && targetClass.wing !== faculty.wing) {
      const targetWingLabel = targetClass.wing || 'Unassigned';
      req.flash(
        'error',
        `Wing mismatch! ${faculty.name} belongs to ${faculty.wing} and cannot be assigned to a ${targetWingLabel} class (${targetClass.standard} - ${targetClass.division}).`
      );
      return res.redirect(`/admin/timetable/faculty/${facultyId}`);
    }

    // 2. Validate start/end time range
    const newStartMin = parseTimeToMinutes(startTime);
    const newEndMin = parseTimeToMinutes(endTime);
    if (newStartMin === null || newEndMin === null || newStartMin >= newEndMin) {
      req.flash('error', 'Please enter a valid time range where End Time is after Start Time.');
      return res.redirect(`/admin/timetable/faculty/${facultyId}`);
    }

    // 3. Strict same-teacher, same-day clash check (period duplicate OR overlapping time range)
    const teacherDayEntries = await Timetable.find({ faculty: facultyId, day })
      .populate('class', 'standard division')
      .lean();

    for (const existing of teacherDayEntries) {
      if (existing.period === period) {
        const clsName = existing.class ? `${existing.class.standard} - ${existing.class.division}` : 'a class';
        req.flash(
          'error',
          `Not allowed! ${faculty.name} already has Period ${period} (${existing.startTime}–${existing.endTime}) assigned on ${day} for ${clsName} (${existing.subject}). A teacher can only take one period per hour. Remove the existing slot first to change it.`
        );
        return res.redirect(`/admin/timetable/faculty/${facultyId}`);
      }

      const exStart = parseTimeToMinutes(existing.startTime);
      const exEnd = parseTimeToMinutes(existing.endTime);
      if (exStart !== null && exEnd !== null && rangesOverlap(newStartMin, newEndMin, exStart, exEnd)) {
        const clsName = existing.class ? `${existing.class.standard} - ${existing.class.division}` : 'a class';
        req.flash(
          'error',
          `Time clash! ${faculty.name} is already teaching ${existing.subject} (${clsName}) on ${day} during Period ${existing.period} (${existing.startTime}–${existing.endTime}).`
        );
        return res.redirect(`/admin/timetable/faculty/${facultyId}`);
      }
    }

    // 4. Class clash check (same class, same day, same period OR overlapping time with another teacher)
    const classDayEntries = await Timetable.find({
      class: classId,
      day,
      faculty: { $ne: facultyId },
    })
      .populate('faculty', 'name')
      .lean();

    for (const existing of classDayEntries) {
      const exStart = parseTimeToMinutes(existing.startTime);
      const exEnd = parseTimeToMinutes(existing.endTime);
      const timeOverlaps = exStart !== null && exEnd !== null && rangesOverlap(newStartMin, newEndMin, exStart, exEnd);

      if (existing.period === period || timeOverlaps) {
        const teacherName = existing.faculty ? existing.faculty.name : 'Another teacher';
        req.flash(
          'error',
          `Class clash detected! ${teacherName} is already teaching ${existing.subject} to ${targetClass.standard} - ${targetClass.division} on ${day}, Period ${existing.period} (${existing.startTime}–${existing.endTime}).`
        );
        return res.redirect(`/admin/timetable/faculty/${facultyId}`);
      }
    }

    // Create strictly (never silently overwrite an existing period slot)
    await Timetable.create({
      faculty: facultyId,
      day,
      period,
      startTime: String(startTime).trim(),
      endTime: String(endTime).trim(),
      class: classId,
      subject: String(subject).trim(),
    });

    req.flash('success', `Timetable slot saved for ${day}, Period ${period} (${startTime}–${endTime}).`);
    return res.redirect(`/admin/timetable/faculty/${facultyId}`);
  } catch (err) {
    if (err.code === 11000) {
      req.flash('error', 'A teacher cannot be assigned more than one period in the same day and hour. Remove the existing slot first.');
      return res.redirect(`/admin/timetable/faculty/${facultyId}`);
    }
    return next(err);
  }
}

async function deleteTimetableEntry(req, res, next) {
  const { id: facultyId, entryId } = req.params;
  try {
    if (!isValidObjectId(facultyId) || !isValidObjectId(entryId)) {
      req.flash('error', 'Invalid timetable entry ID.');
      return res.redirect(`/admin/timetable/faculty/${facultyId}`);
    }

    await Timetable.findOneAndDelete({ _id: entryId, faculty: facultyId });
    req.flash('success', 'Timetable slot cleared.');
    return res.redirect(`/admin/timetable/faculty/${facultyId}`);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  index,
  viewFacultyTimetable,
  upsertTimetableEntry,
  deleteTimetableEntry,
};
