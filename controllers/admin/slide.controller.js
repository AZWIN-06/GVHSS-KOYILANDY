const { validationResult } = require('express-validator');
const Slide = require('../../models/Slide');
const { SLIDE_TYPES } = require('../../utils/constants');
const { safeUnlinkPublicFile, isValidObjectId } = require('../../utils/helpers');

async function listSlides(req, res, next) {
  try {
    const slides = await Slide.find().sort({ order: 1, createdAt: -1 }).lean();
    res.render('admin/slides/index', {
      title: 'Manage Carousel Slides',
      slides,
    });
  } catch (err) {
    next(err);
  }
}

function renderNewSlide(req, res) {
  res.render('admin/slides/form', {
    title: 'Add Carousel Slide',
    mode: 'create',
    slide: { type: 'general', order: 0, isActive: true },
    slideTypes: SLIDE_TYPES,
    errors: [],
  });
}

async function createSlide(req, res, next) {
  const uploadedImage = req.file ? (req.file.publicUrl || `/uploads/slides/${req.file.filename}`) : null;
  try {
    const errors = validationResult(req);
    const errorList = errors.array();
    if (!uploadedImage) {
      errorList.push({ msg: 'Please upload a slide image (JPEG, PNG, WEBP, or GIF).' });
    }

    if (errorList.length > 0) {
      if (uploadedImage) safeUnlinkPublicFile(uploadedImage);
      return res.status(400).render('admin/slides/form', {
        title: 'Add Carousel Slide',
        mode: 'create',
        slide: { ...req.body, isActive: req.body.isActive === 'on' },
        slideTypes: SLIDE_TYPES,
        errors: errorList,
      });
    }

    await Slide.create({
      title: String(req.body.title).trim(),
      caption: req.body.caption || '',
      image: uploadedImage,
      type: req.body.type || 'general',
      order: Number(req.body.order) || 0,
      isActive: req.body.isActive === 'on' || req.body.isActive === 'true',
    });

    req.flash('success', 'Carousel slide added successfully.');
    return res.redirect('/admin/slides');
  } catch (err) {
    if (uploadedImage) safeUnlinkPublicFile(uploadedImage);
    return next(err);
  }
}

async function renderEditSlide(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).render('errors/404', { title: 'Slide Not Found', message: 'Invalid slide ID.' });
    }
    const slide = await Slide.findById(req.params.id).lean();
    if (!slide) {
      return res.status(404).render('errors/404', { title: 'Slide Not Found', message: 'Slide not found.' });
    }
    return res.render('admin/slides/form', {
      title: `Edit Slide — ${slide.title}`,
      mode: 'edit',
      slide,
      slideTypes: SLIDE_TYPES,
      errors: [],
    });
  } catch (err) {
    return next(err);
  }
}

async function updateSlide(req, res, next) {
  const newImage = req.file ? (req.file.publicUrl || `/uploads/slides/${req.file.filename}`) : null;
  try {
    if (!isValidObjectId(req.params.id)) {
      if (newImage) safeUnlinkPublicFile(newImage);
      return res.status(404).render('errors/404', { title: 'Slide Not Found', message: 'Invalid slide ID.' });
    }
    const slide = await Slide.findById(req.params.id);
    if (!slide) {
      if (newImage) safeUnlinkPublicFile(newImage);
      return res.status(404).render('errors/404', { title: 'Slide Not Found', message: 'Slide not found.' });
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      if (newImage) safeUnlinkPublicFile(newImage);
      return res.status(400).render('admin/slides/form', {
        title: `Edit Slide — ${slide.title}`,
        mode: 'edit',
        slide: {
          ...slide.toObject(),
          ...req.body,
          _id: slide._id,
          isActive: req.body.isActive === 'on',
        },
        slideTypes: SLIDE_TYPES,
        errors: errors.array(),
      });
    }

    const oldImage = slide.image;
    slide.title = String(req.body.title).trim();
    slide.caption = req.body.caption || '';
    slide.type = req.body.type || 'general';
    slide.order = Number(req.body.order) || 0;
    slide.isActive = req.body.isActive === 'on' || req.body.isActive === 'true';
    if (newImage) {
      slide.image = newImage;
    }

    await slide.save();
    if (newImage && oldImage) {
      safeUnlinkPublicFile(oldImage);
    }

    req.flash('success', 'Slide updated successfully.');
    return res.redirect('/admin/slides');
  } catch (err) {
    if (newImage) safeUnlinkPublicFile(newImage);
    return next(err);
  }
}

async function deleteSlide(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      req.flash('error', 'Invalid slide ID.');
      return res.redirect('/admin/slides');
    }
    const slide = await Slide.findByIdAndDelete(req.params.id);
    if (!slide) {
      req.flash('error', 'Slide not found.');
      return res.redirect('/admin/slides');
    }
    if (slide.image) safeUnlinkPublicFile(slide.image);
    req.flash('success', `Slide "${slide.title}" deleted.`);
    return res.redirect('/admin/slides');
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listSlides,
  renderNewSlide,
  createSlide,
  renderEditSlide,
  updateSlide,
  deleteSlide,
};
