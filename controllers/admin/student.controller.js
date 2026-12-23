const { validationResult } = require('express-validator');
const Student = require('../../models/Student');
const ClassRoom = require('../../models/ClassRoom');
const User = require('../../models/User');
const Attendance = require('../../models/Attendance');
const ChangeRequest = require('../../models/ChangeRequest');
const { createLinkedUser, syncUserEmail, removeLinkedUser } = require('../../services/user.service');
const { sendPasswordResetEmail } = require('../../services/password.service');
const {
  escapeRegex,
  getBaseUrl,
  safeUnlinkPublicFile,
  isValidObjectId,
} = require('../../utils/helpers');
const { ROLES, BLOOD_GROUPS } = require('../../utils/constants');

const PAGE_SIZE = 15;

async function listStudents(req, res, next) {
  try {
    const search = String(req.query.q || '').trim();
    const classFilter = String(req.query.classId || '').trim();
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);

    const query = {};
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      query.$or = [{ name: rx }, { admissionNo: rx }, { email: rx }, { phone: rx }];
    }
    if (classFilter && isValidObjectId(classFilter)) {
      query.class = classFilter;
    }

    const [total, students, classes] = await Promise.all([
      Student.countDocuments(query),
      Student.find(query)
        .populate('class', 'standard division academicYear')
        .sort({ admissionNo: 1 })
        .skip((page - 1) * PAGE_SIZE)
        .limit(PAGE_SIZE)
        .lean(),
      ClassRoom.find().sort({ academicYear: -1, standard: 1, division: 1 }).lean(),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

    res.render('admin/students/index', {
      title: 'Manage Students',
      students,
      classes,
      search,
      classFilter,
      pagination: { page, totalPages, total, pageSize: PAGE_SIZE },
    });
  } catch (err) {
    next(err);
  }
}

async function renderNewStudent(req, res, next) {
  try {
    const classes = await ClassRoom.find().sort({ academicYear: -1, standard: 1, division: 1 }).lean();
    res.render('admin/students/form', {
      title: 'Add Student',
      mode: 'create',
      student: {},
      classes,
      bloodGroups: BLOOD_GROUPS,
      errors: [],
    });
  } catch (err) {
    next(err);
  }
}

async function createStudent(req, res, next) {
  const uploadedPhoto = req.file ? (req.file.publicUrl || `/uploads/photos/${req.file.filename}`) : null;
  try {
    const errors = validationResult(req);
    const classes = await ClassRoom.find().sort({ academicYear: -1, standard: 1, division: 1 }).lean();

    if (!errors.isEmpty()) {
      if (uploadedPhoto) safeUnlinkPublicFile(uploadedPhoto);
      return res.status(400).render('admin/students/form', {
        title: 'Add Student',
        mode: 'create',
        student: req.body,
        classes,
        bloodGroups: BLOOD_GROUPS,
        errors: errors.array(),
      });
    }

    const studentData = {
      admissionNo: String(req.body.admissionNo).trim().toUpperCase(),
      name: String(req.body.name).trim(),
      phone: req.body.phone || '',
      email: String(req.body.email).trim().toLowerCase(),
      parentName: req.body.parentName || '',
      parentPhone: req.body.parentPhone || '',
      parentEmail: req.body.parentEmail || '',
      address: req.body.address || '',
      bloodGroup: req.body.bloodGroup || '',
      class: req.body.class || null,
      identificationMark: req.body.identificationMark || '',
      DOB: req.body.DOB ? new Date(req.body.DOB) : null,
      photo: uploadedPhoto,
    };

    const existingUser = await User.findOne({ email: studentData.email });
    if (existingUser) {
      if (uploadedPhoto) safeUnlinkPublicFile(uploadedPhoto);
      return res.status(400).render('admin/students/form', {
        title: 'Add Student',
        mode: 'create',
        student: req.body,
        classes,
        bloodGroups: BLOOD_GROUPS,
        errors: [{ msg: `Email "${studentData.email}" already belongs to an account.` }],
      });
    }

    const student = await Student.create(studentData);

    try {
      await createLinkedUser({
        email: student.email,
        role: ROLES.STUDENT,
        refId: student._id,
        refModel: 'Student',
        recipientName: student.name,
        baseUrl: getBaseUrl(req),
      });
    } catch (userErr) {
      await Student.findByIdAndDelete(student._id);
      if (uploadedPhoto) safeUnlinkPublicFile(uploadedPhoto);
      throw userErr;
    }

    req.flash('success', `Student "${student.name}" added and password setup link sent to ${student.email}.`);
    return res.redirect('/admin/students');
  } catch (err) {
    if (uploadedPhoto) safeUnlinkPublicFile(uploadedPhoto);
    if (err.code === 11000) {
      const classes = await ClassRoom.find().sort({ academicYear: -1, standard: 1, division: 1 }).lean();
      return res.status(400).render('admin/students/form', {
        title: 'Add Student',
        mode: 'create',
        student: req.body,
        classes,
        bloodGroups: BLOOD_GROUPS,
        errors: [{ msg: 'A student with that admission number or email already exists.' }],
      });
    }
    return next(err);
  }
}

async function renderEditStudent(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).render('errors/404', { title: 'Student Not Found', message: 'Invalid student ID.' });
    }
    const [student, classes, userAccount] = await Promise.all([
      Student.findById(req.params.id).lean(),
      ClassRoom.find().sort({ academicYear: -1, standard: 1, division: 1 }).lean(),
      User.findOne({ refId: req.params.id, refModel: 'Student' }).select('email isActive lastLoginAt passwordHash').lean(),
    ]);

    if (!student) {
      return res.status(404).render('errors/404', { title: 'Student Not Found', message: 'Student record not found.' });
    }

    return res.render('admin/students/form', {
      title: `Edit Student — ${student.name}`,
      mode: 'edit',
      student,
      classes,
      bloodGroups: BLOOD_GROUPS,
      userAccount,
      errors: [],
    });
  } catch (err) {
    return next(err);
  }
}

async function updateStudent(req, res, next) {
  const newPhoto = req.file ? (req.file.publicUrl || `/uploads/photos/${req.file.filename}`) : null;
  try {
    if (!isValidObjectId(req.params.id)) {
      if (newPhoto) safeUnlinkPublicFile(newPhoto);
      return res.status(404).render('errors/404', { title: 'Student Not Found', message: 'Invalid student ID.' });
    }

    const student = await Student.findById(req.params.id);
    if (!student) {
      if (newPhoto) safeUnlinkPublicFile(newPhoto);
      return res.status(404).render('errors/404', { title: 'Student Not Found', message: 'Student record not found.' });
    }

    const errors = validationResult(req);
    const classes = await ClassRoom.find().sort({ academicYear: -1, standard: 1, division: 1 }).lean();

    if (!errors.isEmpty()) {
      if (newPhoto) safeUnlinkPublicFile(newPhoto);
      return res.status(400).render('admin/students/form', {
        title: `Edit Student — ${student.name}`,
        mode: 'edit',
        student: { ...student.toObject(), ...req.body, _id: student._id },
        classes,
        bloodGroups: BLOOD_GROUPS,
        errors: errors.array(),
      });
    }

    const oldEmail = student.email;
    const newEmail = String(req.body.email).trim().toLowerCase();
    const oldPhoto = student.photo;

    student.admissionNo = String(req.body.admissionNo).trim().toUpperCase();
    student.name = String(req.body.name).trim();
    student.phone = req.body.phone || '';
    student.email = newEmail;
    student.parentName = req.body.parentName || '';
    student.parentPhone = req.body.parentPhone || '';
    student.parentEmail = req.body.parentEmail || '';
    student.address = req.body.address || '';
    student.bloodGroup = req.body.bloodGroup || '';
    student.class = req.body.class || null;
    student.identificationMark = req.body.identificationMark || '';
    student.DOB = req.body.DOB ? new Date(req.body.DOB) : null;
    if (newPhoto) {
      student.photo = newPhoto;
    }

    await student.validate();
    if (newEmail !== oldEmail) {
      await syncUserEmail(student._id, 'Student', newEmail);
    }
    await student.save();

    if (newPhoto && oldPhoto) {
      safeUnlinkPublicFile(oldPhoto);
    }

    req.flash('success', `Student "${student.name}" updated successfully.`);
    return res.redirect('/admin/students');
  } catch (err) {
    if (newPhoto) safeUnlinkPublicFile(newPhoto);
    if (err.code === 11000 || err.statusCode === 400) {
      req.flash('error', err.statusCode === 400 ? err.message : 'Admission number or email already in use.');
      return res.redirect(`/admin/students/${req.params.id}/edit`);
    }
    return next(err);
  }
}

async function deleteStudent(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      req.flash('error', 'Invalid student ID.');
      return res.redirect('/admin/students');
    }

    const student = await Student.findByIdAndDelete(req.params.id);
    if (!student) {
      req.flash('error', 'Student not found.');
      return res.redirect('/admin/students');
    }

    if (student.photo) safeUnlinkPublicFile(student.photo);

    await Promise.all([
      removeLinkedUser(student._id, 'Student'),
      ChangeRequest.deleteMany({ requesterType: 'Student', requesterId: student._id }),
      Attendance.updateMany({}, { $pull: { records: { student: student._id } } }),
    ]);

    req.flash('success', `Student "${student.name}" and linked account deleted.`);
    return res.redirect('/admin/students');
  } catch (err) {
    return next(err);
  }
}

async function resendStudentInvite(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      req.flash('error', 'Invalid student ID.');
      return res.redirect('/admin/students');
    }
    const user = await User.findOne({ refId: req.params.id, refModel: 'Student' });
    if (!user) {
      req.flash('error', 'No login account found for this student.');
      return res.redirect(`/admin/students/${req.params.id}/edit`);
    }
    await sendPasswordResetEmail(user, getBaseUrl(req));
    req.flash('success', `Password reset link sent to ${user.email}.`);
    return res.redirect(`/admin/students/${req.params.id}/edit`);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listStudents,
  renderNewStudent,
  createStudent,
  renderEditStudent,
  updateStudent,
  deleteStudent,
  resendStudentInvite,
};
