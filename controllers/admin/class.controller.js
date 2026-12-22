const { validationResult } = require('express-validator');
const ClassRoom = require('../../models/ClassRoom');
const Faculty = require('../../models/Faculty');
const Student = require('../../models/Student');
const Timetable = require('../../models/Timetable');
const { STANDARDS, WINGS, WING_CODES } = require('../../utils/constants');
const { isValidObjectId } = require('../../utils/helpers');

async function syncFacultyClassTeacher(classId, newFacultyId, oldFacultyId) {
  const oldStr = oldFacultyId ? String(oldFacultyId) : null;
  const newStr = newFacultyId ? String(newFacultyId) : null;

  if (oldStr && oldStr !== newStr) {
    await Faculty.updateOne(
      { _id: oldStr, classTeacherOf: classId },
      { $set: { classTeacherOf: null } }
    );
  }

  if (newStr) {
    const teacher = await Faculty.findById(newStr);
    if (teacher && teacher.classTeacherOf && String(teacher.classTeacherOf) !== String(classId)) {
      await ClassRoom.updateOne(
        { _id: teacher.classTeacherOf, classTeacher: newStr },
        { $set: { classTeacher: null } }
      );
    }
    await Faculty.updateOne({ _id: newStr }, { $set: { classTeacherOf: classId } });
  }
}

async function listClasses(req, res, next) {
  try {
    const wingFilter = WING_CODES.includes(req.query.wing) ? req.query.wing : '';
    const query = wingFilter ? { wing: wingFilter } : {};

    const classes = await ClassRoom.find(query)
      .populate('classTeacher', 'name email wing')
      .sort({ wing: 1, academicYear: -1, standard: 1, division: 1 })
      .lean();

    const studentCounts = await Student.aggregate([
      { $match: { class: { $ne: null } } },
      { $group: { _id: '$class', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(studentCounts.map((c) => [String(c._id), c.count]));

    const enriched = classes.map((c) => ({
      ...c,
      studentCount: countMap.get(String(c._id)) || 0,
    }));

    res.render('admin/classes/index', {
      title: 'Manage Classes',
      classes: enriched,
      wingFilter,
      wings: WINGS,
    });
  } catch (err) {
    next(err);
  }
}

async function renderNewClass(req, res, next) {
  try {
    const facultyList = await Faculty.find().sort({ name: 1 }).lean();
    res.render('admin/classes/form', {
      title: 'Add Class',
      mode: 'create',
      classRoom: { academicYear: `${new Date().getFullYear()}-${String((new Date().getFullYear() + 1) % 100).padStart(2, '0')}` },
      facultyList,
      standards: STANDARDS,
      wings: WINGS,
      errors: [],
    });
  } catch (err) {
    next(err);
  }
}

async function createClass(req, res, next) {
  try {
    const errors = validationResult(req);
    const facultyList = await Faculty.find().sort({ name: 1 }).lean();

    if (!errors.isEmpty()) {
      return res.status(400).render('admin/classes/form', {
        title: 'Add Class',
        mode: 'create',
        classRoom: req.body,
        facultyList,
        standards: STANDARDS,
        wings: WINGS,
        errors: errors.array(),
      });
    }

    const classRoom = await ClassRoom.create({
      wing: req.body.wing || '',
      standard: String(req.body.standard).trim(),
      division: String(req.body.division).trim().toUpperCase(),
      academicYear: String(req.body.academicYear).trim(),
      classTeacher: req.body.classTeacher || null,
    });

    if (classRoom.classTeacher) {
      await syncFacultyClassTeacher(classRoom._id, classRoom.classTeacher, null);
    }

    req.flash('success', `Class "${classRoom.standard} - ${classRoom.division}" created.`);
    return res.redirect('/admin/classes');
  } catch (err) {
    if (err.code === 11000) {
      const facultyList = await Faculty.find().sort({ name: 1 }).lean();
      return res.status(400).render('admin/classes/form', {
        title: 'Add Class',
        mode: 'create',
        classRoom: req.body,
        facultyList,
        standards: STANDARDS,
        wings: WINGS,
        errors: [{ msg: 'This standard, division, and academic year combination already exists.' }],
      });
    }
    return next(err);
  }
}

async function renderEditClass(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).render('errors/404', { title: 'Class Not Found', message: 'Invalid class ID.' });
    }
    const [classRoom, facultyList, studentCount] = await Promise.all([
      ClassRoom.findById(req.params.id).lean(),
      Faculty.find().sort({ name: 1 }).lean(),
      Student.countDocuments({ class: req.params.id }),
    ]);

    if (!classRoom) {
      return res.status(404).render('errors/404', { title: 'Class Not Found', message: 'Class not found.' });
    }

    return res.render('admin/classes/form', {
      title: `Edit Class — ${classRoom.standard} - ${classRoom.division}`,
      mode: 'edit',
      classRoom,
      facultyList,
      standards: STANDARDS,
      wings: WINGS,
      studentCount,
      errors: [],
    });
  } catch (err) {
    return next(err);
  }
}

async function updateClass(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).render('errors/404', { title: 'Class Not Found', message: 'Invalid class ID.' });
    }

    const classRoom = await ClassRoom.findById(req.params.id);
    if (!classRoom) {
      return res.status(404).render('errors/404', { title: 'Class Not Found', message: 'Class not found.' });
    }

    const errors = validationResult(req);
    const facultyList = await Faculty.find().sort({ name: 1 }).lean();

    if (!errors.isEmpty()) {
      return res.status(400).render('admin/classes/form', {
        title: `Edit Class — ${classRoom.standard} - ${classRoom.division}`,
        mode: 'edit',
        classRoom: { ...classRoom.toObject(), ...req.body, _id: classRoom._id },
        facultyList,
        standards: STANDARDS,
        wings: WINGS,
        errors: errors.array(),
      });
    }

    const oldFacultyId = classRoom.classTeacher;
    const newFacultyId = req.body.classTeacher || null;

    classRoom.wing = req.body.wing || '';
    classRoom.standard = String(req.body.standard).trim();
    classRoom.division = String(req.body.division).trim().toUpperCase();
    classRoom.academicYear = String(req.body.academicYear).trim();
    classRoom.classTeacher = newFacultyId;

    await classRoom.save();
    await syncFacultyClassTeacher(classRoom._id, newFacultyId, oldFacultyId);

    req.flash('success', `Class "${classRoom.standard} - ${classRoom.division}" updated.`);
    return res.redirect('/admin/classes');
  } catch (err) {
    if (err.code === 11000) {
      req.flash('error', 'That class already exists for the selected academic year.');
      return res.redirect(`/admin/classes/${req.params.id}/edit`);
    }
    return next(err);
  }
}

async function deleteClass(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      req.flash('error', 'Invalid class ID.');
      return res.redirect('/admin/classes');
    }

    const enrolledCount = await Student.countDocuments({ class: req.params.id });
    if (enrolledCount > 0) {
      req.flash('error', `Cannot delete class while ${enrolledCount} student(s) are enrolled. Reassign them first.`);
      return res.redirect('/admin/classes');
    }

    const classRoom = await ClassRoom.findByIdAndDelete(req.params.id);
    if (!classRoom) {
      req.flash('error', 'Class not found.');
      return res.redirect('/admin/classes');
    }

    await Promise.all([
      Faculty.updateMany({ classTeacherOf: classRoom._id }, { $set: { classTeacherOf: null } }),
      Timetable.deleteMany({ class: classRoom._id }),
    ]);

    req.flash('success', `Class "${classRoom.standard} - ${classRoom.division}" deleted.`);
    return res.redirect('/admin/classes');
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listClasses,
  renderNewClass,
  createClass,
  renderEditClass,
  updateClass,
  deleteClass,
};
