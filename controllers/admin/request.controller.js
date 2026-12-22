const { validationResult } = require('express-validator');
const ChangeRequest = require('../../models/ChangeRequest');
const Student = require('../../models/Student');
const Faculty = require('../../models/Faculty');
const { syncUserEmail } = require('../../services/user.service');
const {
  REQUEST_STATUS,
  STUDENT_EDITABLE_FIELDS,
  FACULTY_EDITABLE_FIELDS,
  BLOOD_GROUPS,
} = require('../../utils/constants');
const { parseCommaList, isValidObjectId } = require('../../utils/helpers');

function getFieldLabel(requesterType, field) {
  const map = requesterType === 'Student' ? STUDENT_EDITABLE_FIELDS : FACULTY_EDITABLE_FIELDS;
  return map[field] || field;
}

async function listRequests(req, res, next) {
  try {
    const statusFilter = ['pending', 'approved', 'rejected', 'all'].includes(req.query.status)
      ? req.query.status
      : 'pending';
    const typeFilter = ['Student', 'Faculty'].includes(req.query.type) ? req.query.type : '';

    const query = {};
    if (statusFilter !== 'all') query.status = statusFilter;
    if (typeFilter) query.requesterType = typeFilter;

    const [requests, counts] = await Promise.all([
      ChangeRequest.find(query)
        .populate('requesterId', 'name email admissionNo role')
        .populate('reviewedBy', 'email')
        .sort({ createdAt: -1 })
        .lean(),
      ChangeRequest.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    const countMap = { pending: 0, approved: 0, rejected: 0 };
    for (const c of counts) countMap[c._id] = c.count;

    res.render('admin/requests/index', {
      title: 'Change Requests',
      requests,
      statusFilter,
      typeFilter,
      counts: countMap,
      getFieldLabel,
    });
  } catch (err) {
    next(err);
  }
}

async function showRequest(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).render('errors/404', { title: 'Request Not Found', message: 'Invalid request ID.' });
    }

    const request = await ChangeRequest.findById(req.params.id)
      .populate('requesterId')
      .populate('reviewedBy', 'email')
      .lean();

    if (!request) {
      return res.status(404).render('errors/404', { title: 'Request Not Found', message: 'Change request not found.' });
    }

    return res.render('admin/requests/detail', {
      title: 'Review Change Request',
      request,
      fieldLabel: getFieldLabel(request.requesterType, request.field),
      errors: [],
    });
  } catch (err) {
    return next(err);
  }
}

async function reviewRequest(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      req.flash('error', 'Invalid request ID.');
      return res.redirect('/admin/requests');
    }

    const request = await ChangeRequest.findById(req.params.id);
    if (!request) {
      req.flash('error', 'Change request not found.');
      return res.redirect('/admin/requests');
    }

    if (request.status !== REQUEST_STATUS.PENDING) {
      req.flash('info', 'This request has already been reviewed.');
      return res.redirect(`/admin/requests/${request._id}`);
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      req.flash('error', errors.array().map((e) => e.msg).join(' '));
      return res.redirect(`/admin/requests/${request._id}`);
    }

    const { action, adminRemark } = req.body;

    if (action === 'approve') {
      const allowedMap =
        request.requesterType === 'Student' ? STUDENT_EDITABLE_FIELDS : FACULTY_EDITABLE_FIELDS;
      if (!Object.prototype.hasOwnProperty.call(allowedMap, request.field)) {
        req.flash('error', `Field "${request.field}" cannot be updated via change request.`);
        return res.redirect(`/admin/requests/${request._id}`);
      }

      const Model = request.requesterType === 'Student' ? Student : Faculty;
      const doc = await Model.findById(request.requesterId);
      if (!doc) {
        req.flash('error', `The ${request.requesterType.toLowerCase()} record no longer exists.`);
        return res.redirect('/admin/requests');
      }

      let newValue = String(request.requestedValue).trim();
      let syncEmailTarget = null;

      if (request.field === 'email' || request.field === 'parentEmail') {
        newValue = newValue.toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newValue)) {
          req.flash('error', 'Requested email address is not valid.');
          return res.redirect(`/admin/requests/${request._id}`);
        }
        if (request.field === 'email') {
          syncEmailTarget = newValue;
        }
      } else if (request.field === 'DOB') {
        const parsedDate = new Date(newValue);
        if (Number.isNaN(parsedDate.getTime())) {
          req.flash('error', 'Requested date of birth is not valid.');
          return res.redirect(`/admin/requests/${request._id}`);
        }
        newValue = parsedDate;
      } else if (request.field === 'bloodGroup') {
        if (!BLOOD_GROUPS.includes(newValue)) {
          req.flash('error', `Requested blood group must be one of: ${BLOOD_GROUPS.join(', ')}.`);
          return res.redirect(`/admin/requests/${request._id}`);
        }
      } else if (request.field === 'subjects' || request.field === 'qualifications') {
        newValue = parseCommaList(newValue);
      }

      doc[request.field] = newValue;
      await doc.validate();

      if (syncEmailTarget) {
        await syncUserEmail(doc._id, request.requesterType, syncEmailTarget);
      }
      await doc.save();

      request.status = REQUEST_STATUS.APPROVED;
    } else {
      request.status = REQUEST_STATUS.REJECTED;
    }

    request.adminRemark = adminRemark ? String(adminRemark).trim() : '';
    request.reviewedBy = req.user._id;
    request.reviewedAt = new Date();
    await request.save();

    req.flash(
      'success',
      `Request ${request.status === REQUEST_STATUS.APPROVED ? 'approved and profile updated' : 'rejected'}.`
    );
    return res.redirect('/admin/requests');
  } catch (err) {
    if (err.statusCode === 400 || err.code === 11000) {
      req.flash('error', err.statusCode === 400 ? err.message : 'Requested value conflicts with an existing record.');
      return res.redirect(`/admin/requests/${req.params.id}`);
    }
    return next(err);
  }
}

module.exports = {
  listRequests,
  showRequest,
  reviewRequest,
};
