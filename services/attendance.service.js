const Attendance = require('../models/Attendance');

async function getStudentAttendanceSummary(studentId, options = {}) {
  const query = { 'records.student': studentId };
  if (options.fromDate || options.toDate) {
    query.date = {};
    if (options.fromDate) query.date.$gte = options.fromDate;
    if (options.toDate) query.date.$lte = options.toDate;
  }

  const docs = await Attendance.find(query)
    .populate('class', 'standard division academicYear')
    .populate('markedBy', 'name')
    .sort({ date: -1 })
    .lean();

  const entries = [];
  let present = 0;
  let absent = 0;
  let late = 0;

  for (const doc of docs) {
    const rec = doc.records.find((r) => String(r.student) === String(studentId));
    if (!rec) continue;
    if (rec.status === 'present') present += 1;
    else if (rec.status === 'absent') absent += 1;
    else if (rec.status === 'late') late += 1;

    entries.push({
      date: doc.date,
      status: rec.status,
      class: doc.class,
      markedBy: doc.markedBy,
    });
  }

  const total = present + absent + late;
  // Late counts as attended for percentage calculation, or clearly display both breakdown and percentage
  const attended = present + late;
  const percentage = total > 0 ? Math.round((attended / total) * 1000) / 10 : 0;

  return {
    total,
    present,
    absent,
    late,
    attended,
    percentage,
    entries,
  };
}

async function getClassAttendanceHistory(classId, limit = 30) {
  const docs = await Attendance.find({ class: classId })
    .populate('markedBy', 'name')
    .sort({ date: -1 })
    .limit(limit)
    .lean();

  return docs.map((doc) => {
    const counts = { present: 0, absent: 0, late: 0 };
    for (const r of doc.records) {
      if (counts[r.status] !== undefined) counts[r.status] += 1;
    }
    return {
      _id: doc._id,
      date: doc.date,
      markedBy: doc.markedBy,
      total: doc.records.length,
      ...counts,
    };
  });
}

module.exports = {
  getStudentAttendanceSummary,
  getClassAttendanceHistory,
};
