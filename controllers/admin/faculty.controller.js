const { validationResult } = require('express-validator');
const Faculty = require('../../models/Faculty');
const ClassRoom = require('../../models/ClassRoom');
const User = require('../../models/User');
const Timetable = require('../../models/Timetable');
const ChangeRequest = require('../../models/ChangeRequest');
const { createLinkedUser, syncUserEmail, removeLinkedUser } = require('../../services/user.service');
const { sendPasswordResetEmail } = require('../../services/password.service');
const {
  escapeRegex,
  parseCommaList,
  getBaseUrl,
  safeUnlinkPublicFile,
  isValidObjectId,
} = require('../../utils/helpers');
const { ROLES, BLOOD_GROUPS, WINGS, WING_CODES } = require('../../utils/constants');

const PAGE_SIZE = 15;

async function syncClassTeacherAssignment(facultyId, newClassId, oldClassId) {
  const oldStr = oldClassId ? String(oldClassId) : null;
  const newStr = newClassId ? String(newClassId) : null;

  if (oldStr && oldStr !== newStr) {
    await ClassRoom.updateOne(
      { _id: oldStr, classTeacher: facultyId },
      { $set: { classTeacher: null } }
    );
  }

  if (newStr) {
    // Clear any previous class teacher assigned to newClassId
    const targetClass = await ClassRoom.findById(newStr);
    if (targetClass && targetClass.classTeacher && String(targetClass.classTeacher) !== String(facultyId)) {
      await Faculty.updateOne(
        { _id: targetClass.classTeacher, classTeacherOf: newStr },
        { $set: { classTeacherOf: null } }
      );
    }
    await ClassRoom.updateOne({ _id: newStr }, { $set: { classTeacher: facultyId } });
  }
}

async function listFaculty(req, res, next) {
  try {
    const search = String(req.query.q || '').trim();
    const wingFilter = WING_CODES.includes(req.query.wing) ? req.query.wing : '';
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);

    const query = {};
    if (wingFilter) {
      query.wing = wingFilter;
    }
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      query.$or = [{ name: rx }, { email: rx }, { role: rx }, { subjects: rx }];
    }

    const [total, facultyList] = await Promise.all([
      Faculty.countDocuments(query),
      Faculty.find(query)
        .populate('classTeacherOf', 'standard division academicYear wing')
        .sort({ name: 1 })
        .skip((page - 1) * PAGE_SIZE)
        .limit(PAGE_SIZE)
        .lean(),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

    res.render('admin/faculty/index', {
      title: 'Manage Faculty',
      facultyList,
      search,
      wingFilter,
      wings: WINGS,
      pagination: { page, totalPages, total, pageSize: PAGE_SIZE },
    });
  } catch (err) {
    next(err);
  }
}

async function renderNewFaculty(req, res, next) {
  try {
    const classes = await ClassRoom.find().sort({ academicYear: -1, standard: 1, division: 1 }).lean();
    res.render('admin/faculty/form', {
      title: 'Add Faculty Member',
      mode: 'create',
      faculty: {},
      classes,
      bloodGroups: BLOOD_GROUPS,
      wings: WINGS,
      errors: [],
    });
  } catch (err) {
    next(err);
  }
}

async function createFaculty(req, res, next) {
  const uploadedPhoto = req.file ? (req.file.publicUrl || `/uploads/photos/${req.file.filename}`) : null;
  try {
    const errors = validationResult(req);
    const classes = await ClassRoom.find().sort({ academicYear: -1, standard: 1, division: 1 }).lean();

    if (!errors.isEmpty()) {
      if (uploadedPhoto) safeUnlinkPublicFile(uploadedPhoto);
      return res.status(400).render('admin/faculty/form', {
        title: 'Add Faculty Member',
        mode: 'create',
        faculty: req.body,
        classes,
        bloodGroups: BLOOD_GROUPS,
        wings: WINGS,
        errors: errors.array(),
      });
    }

    const facultyData = {
      name: String(req.body.name).trim(),
      phone: req.body.phone || '',
      email: String(req.body.email).trim().toLowerCase(),
      role: req.body.role || 'Teacher',
      wing: req.body.wing || '',
      address: req.body.address || '',
      bloodGroup: req.body.bloodGroup || '',
      subjects: parseCommaList(req.body.subjects),
      qualifications: parseCommaList(req.body.qualifications),
      classTeacherOf: req.body.classTeacherOf || null,
      photo: uploadedPhoto,
    };

    const existingUser = await User.findOne({ email: facultyData.email });
    if (existingUser) {
      if (uploadedPhoto) safeUnlinkPublicFile(uploadedPhoto);
      return res.status(400).render('admin/faculty/form', {
        title: 'Add Faculty Member',
        mode: 'create',
        faculty: req.body,
        classes,
        bloodGroups: BLOOD_GROUPS,
        wings: WINGS,
        errors: [{ msg: `Email "${facultyData.email}" already belongs to an account.` }],
      });
    }

    const faculty = await Faculty.create(facultyData);

    try {
      await createLinkedUser({
        email: faculty.email,
        role: ROLES.FACULTY,
        refId: faculty._id,
        refModel: 'Faculty',
        recipientName: faculty.name,
        baseUrl: getBaseUrl(req),
      });
    } catch (userErr) {
      await Faculty.findByIdAndDelete(faculty._id);
      if (uploadedPhoto) safeUnlinkPublicFile(uploadedPhoto);
      throw userErr;
    }

    if (faculty.classTeacherOf) {
      await syncClassTeacherAssignment(faculty._id, faculty.classTeacherOf, null);
    }

    req.flash('success', `Faculty "${faculty.name}" added and password setup link sent to ${faculty.email}.`);
    return res.redirect('/admin/faculty');
  } catch (err) {
    if (uploadedPhoto) safeUnlinkPublicFile(uploadedPhoto);
    if (err.code === 11000) {
      const classes = await ClassRoom.find().sort({ academicYear: -1, standard: 1, division: 1 }).lean();
      return res.status(400).render('admin/faculty/form', {
        title: 'Add Faculty Member',
        mode: 'create',
        faculty: req.body,
        classes,
        bloodGroups: BLOOD_GROUPS,
        wings: WINGS,
        errors: [{ msg: 'A faculty member with that email already exists.' }],
      });
    }
    return next(err);
  }
}

async function renderEditFaculty(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).render('errors/404', { title: 'Faculty Not Found', message: 'Invalid faculty ID.' });
    }

    const [faculty, classes, userAccount] = await Promise.all([
      Faculty.findById(req.params.id).lean(),
      ClassRoom.find().sort({ academicYear: -1, standard: 1, division: 1 }).lean(),
      User.findOne({ refId: req.params.id, refModel: 'Faculty' }).select('email isActive lastLoginAt passwordHash').lean(),
    ]);

    if (!faculty) {
      return res.status(404).render('errors/404', { title: 'Faculty Not Found', message: 'Faculty record not found.' });
    }

    return res.render('admin/faculty/form', {
      title: `Edit Faculty — ${faculty.name}`,
      mode: 'edit',
      faculty,
      classes,
      bloodGroups: BLOOD_GROUPS,
      wings: WINGS,
      userAccount,
      errors: [],
    });
  } catch (err) {
    return next(err);
  }
}

async function updateFaculty(req, res, next) {
  const newPhoto = req.file ? (req.file.publicUrl || `/uploads/photos/${req.file.filename}`) : null;
  try {
    if (!isValidObjectId(req.params.id)) {
      if (newPhoto) safeUnlinkPublicFile(newPhoto);
      return res.status(404).render('errors/404', { title: 'Faculty Not Found', message: 'Invalid faculty ID.' });
    }

    const faculty = await Faculty.findById(req.params.id);
    if (!faculty) {
      if (newPhoto) safeUnlinkPublicFile(newPhoto);
      return res.status(404).render('errors/404', { title: 'Faculty Not Found', message: 'Faculty record not found.' });
    }

    const errors = validationResult(req);
    const classes = await ClassRoom.find().sort({ academicYear: -1, standard: 1, division: 1 }).lean();

    if (!errors.isEmpty()) {
      if (newPhoto) safeUnlinkPublicFile(newPhoto);
      return res.status(400).render('admin/faculty/form', {
        title: `Edit Faculty — ${faculty.name}`,
        mode: 'edit',
        faculty: { ...faculty.toObject(), ...req.body, _id: faculty._id },
        classes,
        bloodGroups: BLOOD_GROUPS,
        wings: WINGS,
        errors: errors.array(),
      });
    }

    const oldEmail = faculty.email;
    const newEmail = String(req.body.email).trim().toLowerCase();
    const oldClassId = faculty.classTeacherOf;
    const newClassId = req.body.classTeacherOf || null;
    const oldPhoto = faculty.photo;

    faculty.name = String(req.body.name).trim();
    faculty.phone = req.body.phone || '';
    faculty.email = newEmail;
    faculty.role = req.body.role || 'Teacher';
    faculty.wing = req.body.wing || '';
    faculty.address = req.body.address || '';
    faculty.bloodGroup = req.body.bloodGroup || '';
    faculty.subjects = parseCommaList(req.body.subjects);
    faculty.qualifications = parseCommaList(req.body.qualifications);
    faculty.classTeacherOf = newClassId;
    if (newPhoto) {
      faculty.photo = newPhoto;
    }

    await faculty.validate();
    if (newEmail !== oldEmail) {
      await syncUserEmail(faculty._id, 'Faculty', newEmail);
    }
    await faculty.save();
    await syncClassTeacherAssignment(faculty._id, newClassId, oldClassId);

    if (newPhoto && oldPhoto) {
      safeUnlinkPublicFile(oldPhoto);
    }

    req.flash('success', `Faculty "${faculty.name}" updated successfully.`);
    return res.redirect('/admin/faculty');
  } catch (err) {
    if (newPhoto) safeUnlinkPublicFile(newPhoto);
    if (err.code === 11000 || err.statusCode === 400) {
      req.flash('error', err.statusCode === 400 ? err.message : 'Email already in use.');
      return res.redirect(`/admin/faculty/${req.params.id}/edit`);
    }
    return next(err);
  }
}

async function deleteFaculty(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      req.flash('error', 'Invalid faculty ID.');
      return res.redirect('/admin/faculty');
    }

    const faculty = await Faculty.findByIdAndDelete(req.params.id);
    if (!faculty) {
      req.flash('error', 'Faculty member not found.');
      return res.redirect('/admin/faculty');
    }

    if (faculty.photo) safeUnlinkPublicFile(faculty.photo);

    await Promise.all([
      removeLinkedUser(faculty._id, 'Faculty'),
      ClassRoom.updateMany({ classTeacher: faculty._id }, { $set: { classTeacher: null } }),
      Timetable.deleteMany({ faculty: faculty._id }),
      ChangeRequest.deleteMany({ requesterType: 'Faculty', requesterId: faculty._id }),
    ]);

    req.flash('success', `Faculty "${faculty.name}" and linked account deleted.`);
    return res.redirect('/admin/faculty');
  } catch (err) {
    return next(err);
  }
}

async function resendFacultyInvite(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      req.flash('error', 'Invalid faculty ID.');
      return res.redirect('/admin/faculty');
    }
    const user = await User.findOne({ refId: req.params.id, refModel: 'Faculty' });
    if (!user) {
      req.flash('error', 'No login account found for this faculty member.');
      return res.redirect(`/admin/faculty/${req.params.id}/edit`);
    }
    await sendPasswordResetEmail(user, getBaseUrl(req));
    req.flash('success', `Password reset link sent to ${user.email}.`);
    return res.redirect(`/admin/faculty/${req.params.id}/edit`);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listFaculty,
  renderNewFaculty,
  createFaculty,
  renderEditFaculty,
  updateFaculty,
  deleteFaculty,
  resendFacultyInvite,
};
