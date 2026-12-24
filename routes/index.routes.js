const express = require('express');
const router = express.Router();
const Slide = require('../models/Slide');
const Event = require('../models/Event');
const { getSiteSettings } = require('../services/siteSettings.service');
const { isValidObjectId } = require('../utils/helpers');

router.get('/', async (req, res, next) => {
  try {
    const [slides, achievements, events, siteSettings] = await Promise.all([
      Slide.find({ isActive: true }).sort({ order: 1, createdAt: -1 }).lean(),
      Slide.find({ isActive: true, type: 'achievement' }).sort({ order: 1, createdAt: -1 }).limit(4).lean(),
      Event.find({ isPublished: true }).sort({ dateTime: -1 }).limit(6).lean(),
      getSiteSettings(),
    ]);

    res.render('public/home', {
      title: `Welcome to ${siteSettings.schoolName || 'GVHSS Koyilandy'}`,
      slides,
      achievements,
      events,
      siteSettings,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/about', async (req, res, next) => {
  try {
    const siteSettings = await getSiteSettings();
    res.render('public/about', {
      title: 'About Us',
      siteSettings,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/contact', (req, res) => {
  res.redirect('/about#contact');
});

router.get('/clubs', async (req, res, next) => {
  try {
    const siteSettings = await getSiteSettings();
    const allClubs = Array.isArray(siteSettings.clubs)
      ? [...siteSettings.clubs].sort((a, b) => (a.order || 0) - (b.order || 0))
      : [];
    res.render('public/clubs', {
      title: 'Clubs, NCC, SPC & NSS',
      siteSettings,
      units: allClubs.filter((c) => c.category === 'unit'),
      clubs: allClubs.filter((c) => c.category !== 'unit'),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/officials', async (req, res, next) => {
  try {
    const siteSettings = await getSiteSettings();
    const allOfficials = Array.isArray(siteSettings.officials)
      ? [...siteSettings.officials].sort((a, b) => (a.order || 0) - (b.order || 0))
      : [];
    res.render('public/officials', {
      title: 'Officials, PTA & Leadership',
      siteSettings,
      educationOfficials: allOfficials.filter((o) => o.category === 'education'),
      ptaMembers: allOfficials.filter((o) => o.category === 'pta'),
      otherMembers: allOfficials.filter((o) => o.category === 'other'),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/developers', async (req, res, next) => {
  try {
    const siteSettings = await getSiteSettings();
    const developers = Array.isArray(siteSettings.developers)
      ? [...siteSettings.developers].sort((a, b) => (a.order || 0) - (b.order || 0))
      : [];
    res.render('public/developers', {
      title: 'Developers — NSS Unit No. 713',
      siteSettings,
      developers,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/facilities', async (req, res, next) => {
  try {
    const siteSettings = await getSiteSettings();
    const category = String(req.query.category || 'all').toLowerCase();
    const validCategories = ['labs', 'library', 'classrooms', 'stage', 'sports', 'campus', 'other'];
    const activeCategory = validCategories.includes(category) ? category : 'all';

    const allFacilities = Array.isArray(siteSettings.facilities)
      ? [...siteSettings.facilities].sort((a, b) => (a.order || 0) - (b.order || 0))
      : [];
    const facilities =
      activeCategory === 'all'
        ? allFacilities
        : allFacilities.filter((f) => f.category === activeCategory);

    res.render('public/facilities', {
      title: 'Campus Facilities & Gallery',
      siteSettings,
      facilities,
      activeCategory,
      totalCount: allFacilities.length,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/courses/:code', async (req, res, next) => {
  try {
    const siteSettings = await getSiteSettings();
    const requestedCode = String(req.params.code || '').trim().toUpperCase();
    const courses = Array.isArray(siteSettings.courses)
      ? [...siteSettings.courses].sort((a, b) => (a.order || 0) - (b.order || 0))
      : [];

    const course = courses.find((c) => String(c.code || '').toUpperCase() === requestedCode);
    if (!course) {
      return res.status(404).render('errors/404', {
        title: 'Course Not Found',
        message: 'The requested wing or course page was not found.',
      });
    }

    const principals = Array.isArray(siteSettings.principals) ? siteSettings.principals : [];
    const wingPrincipal =
      principals.find((p) => String(p.wing || '').toUpperCase() === requestedCode) || null;

    return res.render('public/course-detail', {
      title: `${course.title} (${course.code})`,
      siteSettings,
      course,
      allCourses: courses,
      wingPrincipal,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/events', async (req, res, next) => {
  try {
    const events = await Event.find({ isPublished: true }).sort({ dateTime: -1 }).lean();
    res.render('public/events', {
      title: 'Events & Announcements',
      events,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/events/:id', async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).render('errors/404', {
        title: 'Event Not Found',
        message: 'The requested event does not exist.',
      });
    }
    const event = await Event.findOne({ _id: req.params.id, isPublished: true }).lean();
    if (!event) {
      return res.status(404).render('errors/404', {
        title: 'Event Not Found',
        message: 'This event could not be found or is not published yet.',
      });
    }
    return res.render('public/event-detail', {
      title: event.title,
      event,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
