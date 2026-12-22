const { validationResult } = require('express-validator');
const Faculty = require('../../models/Faculty');
const ChangeRequest = require('../../models/ChangeRequest');
const { FACULTY_EDITABLE_FIELDS, BLOOD_GROUPS } = require('../../utils/constants');
const { formatFieldValue } = require('../../utils/helpers');

async function listRequests(req, res, next) {
  try {
    const requests = await ChangeRequest.find({ requesterUser: req.user._id })
      .sort({ createdAt: -1 })
      .lean();

    res.render('faculty/requests', {
      title: 'My Change Requests',
      requests,
      fieldLabels: FACULTY_EDITABLE_FIELDS,
    });
  } catch (err) {
    next(err);
  }
}

async function renderNewRequest(req, res, next) {
  try {
    const faculty = await Faculty.findById(req.user.refId).lean();
    if (!faculty) {
      return res.status(404).render('errors/404', {
        title: 'Profile Not Found',
        message: 'Faculty profile not found.',
      });
    }

    const currentValues = {};
    for (const key of Object.keys(FACULTY_EDITABLE_FIELDS)) {
      currentValues[key] = formatFieldValue(key, faculty[key]);
    }

    return res.render('faculty/request-form', {
      title: 'Request Profile Correction',
      faculty,
      fields: FACULTY_EDITABLE_FIELDS,
      currentValues,
      bloodGroups: BLOOD_GROUPS,
      formData: { field: req.query.field || '' },
      errors: [],
    });
  } catch (err) {
    return next(err);
  }
}

async function createRequest(req, res, next) {
  try {
    const faculty = await Faculty.findById(req.user.refId).lean();
    if (!faculty) {
      return res.status(404).render('errors/404', {
        title: 'Profile Not Found',
        message: 'Faculty profile not found.',
      });
    }

    const errors = validationResult(req);
    const currentValues = {};
    for (const key of Object.keys(FACULTY_EDITABLE_FIELDS)) {
      currentValues[key] = formatFieldValue(key, faculty[key]);
    }

    if (!errors.isEmpty()) {
      return res.status(400).render('faculty/request-form', {
        title: 'Request Profile Correction',
        faculty,
        fields: FACULTY_EDITABLE_FIELDS,
        currentValues,
        bloodGroups: BLOOD_GROUPS,
        formData: req.body,
        errors: errors.array(),
      });
    }

    const { field, requestedValue, reason } = req.body;
    const currentValue = formatFieldValue(field, faculty[field]);

    await ChangeRequest.create({
      requesterType: 'Faculty',
      requesterId: faculty._id,
      requesterUser: req.user._id,
      field,
      currentValue,
      requestedValue: String(requestedValue).trim(),
      reason: String(reason).trim(),
    });

    req.flash('success', 'Your change request has been submitted for admin review.');
    return res.redirect('/faculty/requests');
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listRequests,
  renderNewRequest,
  createRequest,
};
