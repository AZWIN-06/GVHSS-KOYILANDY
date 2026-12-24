const { validationResult } = require('express-validator');
const Event = require('../../models/Event');
const { safeUnlinkPublicFile, isValidObjectId } = require('../../utils/helpers');

async function listEvents(req, res, next) {
  try {
    const events = await Event.find().sort({ dateTime: -1 }).lean();
    res.render('admin/events/index', {
      title: 'Manage Events',
      events,
    });
  } catch (err) {
    next(err);
  }
}

function renderNewEvent(req, res) {
  res.render('admin/events/form', {
    title: 'Create Event',
    mode: 'create',
    event: { isPublished: true },
    errors: [],
  });
}

async function createEvent(req, res, next) {
  const uploadedImage = req.file ? (req.file.publicUrl || `/uploads/events/${req.file.filename}`) : null;
  try {
    const errors = validationResult(req);
    const errorList = errors.array();
    if (!uploadedImage) {
      errorList.push({ msg: 'Please upload an event banner image (JPEG, PNG, WEBP, or GIF).' });
    }
    if (errorList.length > 0) {
      if (uploadedImage) safeUnlinkPublicFile(uploadedImage);
      return res.status(400).render('admin/events/form', {
        title: 'Create Event',
        mode: 'create',
        event: { ...req.body, isPublished: req.body.isPublished === 'on' },
        errors: errorList,
      });
    }

    await Event.create({
      title: String(req.body.title).trim(),
      description: String(req.body.description).trim(),
      dateTime: new Date(req.body.dateTime),
      venue: String(req.body.venue).trim(),
      otherDetails: req.body.otherDetails || '',
      image: uploadedImage,
      isPublished: req.body.isPublished === 'on' || req.body.isPublished === 'true',
      createdBy: req.user._id,
    });

    req.flash('success', 'Event created successfully.');
    return res.redirect('/admin/events');
  } catch (err) {
    if (uploadedImage) safeUnlinkPublicFile(uploadedImage);
    return next(err);
  }
}

async function renderEditEvent(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).render('errors/404', { title: 'Event Not Found', message: 'Invalid event ID.' });
    }
    const event = await Event.findById(req.params.id).lean();
    if (!event) {
      return res.status(404).render('errors/404', { title: 'Event Not Found', message: 'Event not found.' });
    }
    return res.render('admin/events/form', {
      title: `Edit Event — ${event.title}`,
      mode: 'edit',
      event,
      errors: [],
    });
  } catch (err) {
    return next(err);
  }
}

async function updateEvent(req, res, next) {
  const newImage = req.file ? (req.file.publicUrl || `/uploads/events/${req.file.filename}`) : null;
  try {
    if (!isValidObjectId(req.params.id)) {
      if (newImage) safeUnlinkPublicFile(newImage);
      return res.status(404).render('errors/404', { title: 'Event Not Found', message: 'Invalid event ID.' });
    }
    const event = await Event.findById(req.params.id);
    if (!event) {
      if (newImage) safeUnlinkPublicFile(newImage);
      return res.status(404).render('errors/404', { title: 'Event Not Found', message: 'Event not found.' });
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      if (newImage) safeUnlinkPublicFile(newImage);
      return res.status(400).render('admin/events/form', {
        title: `Edit Event — ${event.title}`,
        mode: 'edit',
        event: {
          ...event.toObject(),
          ...req.body,
          _id: event._id,
          isPublished: req.body.isPublished === 'on',
        },
        errors: errors.array(),
      });
    }

    const oldImage = event.image;
    event.title = String(req.body.title).trim();
    event.description = String(req.body.description).trim();
    event.dateTime = new Date(req.body.dateTime);
    event.venue = String(req.body.venue).trim();
    event.otherDetails = req.body.otherDetails || '';
    event.isPublished = req.body.isPublished === 'on' || req.body.isPublished === 'true';
    if (newImage) {
      event.image = newImage;
    }

    await event.save();
    if (newImage && oldImage) {
      safeUnlinkPublicFile(oldImage);
    }

    req.flash('success', 'Event updated successfully.');
    return res.redirect('/admin/events');
  } catch (err) {
    if (newImage) safeUnlinkPublicFile(newImage);
    return next(err);
  }
}

async function deleteEvent(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      req.flash('error', 'Invalid event ID.');
      return res.redirect('/admin/events');
    }
    const event = await Event.findByIdAndDelete(req.params.id);
    if (!event) {
      req.flash('error', 'Event not found.');
      return res.redirect('/admin/events');
    }
    if (event.image) safeUnlinkPublicFile(event.image);
    req.flash('success', `Event "${event.title}" deleted.`);
    return res.redirect('/admin/events');
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listEvents,
  renderNewEvent,
  createEvent,
  renderEditEvent,
  updateEvent,
  deleteEvent,
};
