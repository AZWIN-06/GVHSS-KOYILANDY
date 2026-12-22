const Student = require('../../models/Student');
const Attendance = require('../../models/Attendance');
const { getClassAttendanceHistory } = require('../../services/attendance.service');
const { normalizeDateUTC, toInputDate } = require('../../utils/helpers');
const { ATTENDANCE_STATUS } = require('../../utils/constants');

async function renderAttendanceSheet(req, res, next) {
  try {
    const { classRoom, faculty } = req;
    const selectedDate = normalizeDateUTC(req.query.date);
    if (!selectedDate) {
      req.flash('error', 'Invalid date selected.');
      return res.redirect(`/faculty/attendance/${classRoom._id}`);
    }

    const [students, existingAttendance, history] = await Promise.all([
      Student.find({ class: classRoom._id }).sort({ admissionNo: 1 }).lean(),
      Attendance.findOne({ class: classRoom._id, date: selectedDate }).lean(),
      getClassAttendanceHistory(classRoom._id, 20),
    ]);

    const statusMap = new Map();
    if (existingAttendance) {
      for (const rec of existingAttendance.records) {
        statusMap.set(String(rec.student), rec.status);
      }
    }

    const rows = students.map((s) => ({
      student: s,
      status: statusMap.get(String(s._id)) || 'present',
    }));

    return res.render('faculty/attendance', {
      title: `Attendance — ${classRoom.standard} - ${classRoom.division}`,
      faculty,
      classRoom,
      selectedDate: toInputDate(selectedDate),
      isExisting: Boolean(existingAttendance),
      rows,
      history,
    });
  } catch (err) {
    return next(err);
  }
}

async function saveAttendance(req, res, next) {
  try {
    const { classRoom, faculty } = req;
    const selectedDate = normalizeDateUTC(req.body.date);
    if (!selectedDate) {
      req.flash('error', 'Please choose a valid attendance date.');
      return res.redirect(`/faculty/attendance/${classRoom._id}`);
    }

    const students = await Student.find({ class: classRoom._id }).select('_id').lean();
    const submitted = req.body.status || {};

    const records = students.map((s) => {
      const rawStatus = submitted[String(s._id)];
      const status = ATTENDANCE_STATUS.includes(rawStatus) ? rawStatus : 'present';
      return { student: s._id, status };
    });

    await Attendance.findOneAndUpdate(
      { class: classRoom._id, date: selectedDate },
      {
        class: classRoom._id,
        date: selectedDate,
        records,
        markedBy: faculty._id,
      },
      { upsert: true, new: true, runValidators: true }
    );

    const dateStr = toInputDate(selectedDate);
    req.flash('success', `Attendance saved for ${dateStr} (${records.length} students).`);
    return res.redirect(`/faculty/attendance/${classRoom._id}?date=${dateStr}`);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  renderAttendanceSheet,
  saveAttendance,
};
