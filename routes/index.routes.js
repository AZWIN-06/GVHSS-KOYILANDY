const express = require('express');
const router = express.Router();
const Slide = require('../models/Slide');
const Event = require('../models/Event');
const { getSiteSettings } = require('../services/siteSettings.service');
const { isValidObjectId, getBaseUrl } = require('../utils/helpers');

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

router.get('/robots.txt', (req, res) => {
  const baseUrl = getBaseUrl(req);
  res.type('text/plain').send(
    [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /faculty',
      'Disallow: /student',
      'Disallow: /login',
      'Disallow: /logout',
      'Disallow: /forgot-password',
      'Disallow: /reset-password',
      '',
      `Sitemap: ${baseUrl}/sitemap.xml`,
      '',
    ].join('\n')
  );
});

router.get('/sitemap.xml', async (req, res, next) => {
  try {
    const baseUrl = getBaseUrl(req);
    const [siteSettings, events] = await Promise.all([
      getSiteSettings(),
      Event.find({ isPublished: true }).select('_id updatedAt dateTime').sort({ dateTime: -1 }).lean(),
    ]);

    const today = new Date().toISOString().split('T')[0];
    const urls = [
      { loc: `${baseUrl}/`, changefreq: 'daily', priority: '1.0', lastmod: today },
      { loc: `${baseUrl}/about`, changefreq: 'monthly', priority: '0.8', lastmod: today },
      { loc: `${baseUrl}/facilities`, changefreq: 'monthly', priority: '0.8', lastmod: today },
      { loc: `${baseUrl}/clubs`, changefreq: 'monthly', priority: '0.7', lastmod: today },
      { loc: `${baseUrl}/officials`, changefreq: 'monthly', priority: '0.7', lastmod: today },
      { loc: `${baseUrl}/events`, changefreq: 'weekly', priority: '0.8', lastmod: today },
      { loc: `${baseUrl}/developers`, changefreq: 'yearly', priority: '0.4', lastmod: today },
    ];

    const courses = Array.isArray(siteSettings.courses) ? siteSettings.courses : [];
    for (const c of courses) {
      if (c && c.code) {
        urls.push({
          loc: `${baseUrl}/courses/${encodeURIComponent(String(c.code).toLowerCase())}`,
          changefreq: 'monthly',
          priority: '0.8',
          lastmod: today,
        });
      }
    }

    const allFacilities = Array.isArray(siteSettings.facilities) ? siteSettings.facilities : [];
    for (const fac of allFacilities) {
      if (fac && fac._id) {
        urls.push({
          loc: `${baseUrl}/facilities/${fac._id}`,
          changefreq: 'monthly',
          priority: '0.6',
          lastmod: today,
        });
      }
    }

    for (const ev of events) {
      const mod = ev.updatedAt || ev.dateTime;
      urls.push({
        loc: `${baseUrl}/events/${ev._id}`,
        changefreq: 'weekly',
        priority: '0.6',
        lastmod: mod ? new Date(mod).toISOString().split('T')[0] : today,
      });
    }

    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls.map(
        (u) =>
          `  <url><loc>${escapeXml(u.loc)}</loc><lastmod>${u.lastmod}</lastmod><changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`
      ),
      '</urlset>',
    ].join('\n');

    res.type('application/xml').send(xml);
  } catch (err) {
    next(err);
  }
});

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
      title: 'Leadership, PTA & SSG',
      siteSettings,
      stateOfficials: allOfficials.filter((o) => o.category === 'state'),
      educationOfficials: allOfficials.filter((o) => o.category === 'education'),
      ptaMembers: allOfficials.filter((o) => o.category === 'pta'),
      ssgMembers: allOfficials.filter((o) => o.category === 'ssg'),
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

function normalizeWingCode(code) {
  const up = String(code || '').trim().toUpperCase();
  return up === 'HSS' ? 'HSE' : up;
}

router.get('/facilities', async (req, res, next) => {
  try {
    const siteSettings = await getSiteSettings();
    const category = String(req.query.category || 'all').toLowerCase();
    const validCategories = ['labs', 'library', 'classrooms', 'stage', 'sports', 'campus', 'other'];
    const activeCategory = validCategories.includes(category) ? category : 'all';

    const rawWing = String(req.query.wing || 'all').toUpperCase();
    const normalizedWing = rawWing === 'HSS' ? 'HSE' : rawWing;
    const validWings = ['HS', 'HSE', 'VHSE'];
    const activeWing = validWings.includes(normalizedWing) ? normalizedWing : 'all';

    const allFacilities = Array.isArray(siteSettings.facilities)
      ? [...siteSettings.facilities].sort((a, b) => (a.order || 0) - (b.order || 0))
      : [];
    const facilities = allFacilities.filter((f) => {
      const catOk = activeCategory === 'all' || f.category === activeCategory;
      const fWing = normalizeWingCode(f.wing || 'ALL');
      const wingOk = activeWing === 'all' || fWing === activeWing;
      return catOk && wingOk;
    });

    res.render('public/facilities', {
      title: 'Campus Facilities & Gallery',
      siteSettings,
      facilities,
      activeCategory,
      activeWing,
      totalCount: allFacilities.length,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/facilities/:id', async (req, res, next) => {
  try {
    const siteSettings = await getSiteSettings();
    const allFacilities = Array.isArray(siteSettings.facilities)
      ? [...siteSettings.facilities].sort((a, b) => (a.order || 0) - (b.order || 0))
      : [];

    const facility = allFacilities.find((f) => String(f._id) === String(req.params.id));
    if (!facility) {
      return res.status(404).render('errors/404', {
        title: 'Facility Not Found',
        message: 'The requested campus facility could not be found.',
      });
    }

    const galleryImages = [...new Set([
      facility.image,
      ...(Array.isArray(facility.images) ? facility.images : []),
    ].filter(Boolean))];

    const otherFacilities = allFacilities
      .filter((f) => String(f._id) !== String(facility._id))
      .slice(0, 3);

    return res.render('public/facility-detail', {
      title: facility.title,
      metaDescription: facility.description || `${facility.title} at GVHSS Koyilandy.`,
      siteSettings,
      facility,
      galleryImages,
      otherFacilities,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/courses/:code', async (req, res, next) => {
  try {
    const siteSettings = await getSiteSettings();
    const requestedCode = String(req.params.code || '').trim().toUpperCase();
    const requestedWing = normalizeWingCode(requestedCode);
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
      principals.find((p) => normalizeWingCode(p.wing) === requestedWing) || null;

    // Strictly match ONLY images belonging to this specific wing (HS -> HS only, HSE -> HSE only, VHSE -> VHSE only)
    const allFacilities = Array.isArray(siteSettings.facilities)
      ? [...siteSettings.facilities].sort((a, b) => (a.order || 0) - (b.order || 0))
      : [];
    const wingFacilities = allFacilities.filter((f) => normalizeWingCode(f.wing) === requestedWing);

    const wingImageSet = new Set();
    const wingGallery = [];
    const addGalleryItem = (url, caption, facilityId) => {
      if (!url || wingImageSet.has(url)) return;
      wingImageSet.add(url);
      wingGallery.push({ url, caption: caption || course.title, facilityId: facilityId || null });
    };

    (Array.isArray(course.images) ? course.images : []).forEach((url) => {
      addGalleryItem(url, `${course.title} (${course.code})`, null);
    });
    wingFacilities.forEach((fac) => {
      const imgs = [fac.image, ...(Array.isArray(fac.images) ? fac.images : [])].filter(Boolean);
      imgs.forEach((url) => addGalleryItem(url, fac.title, fac._id));
    });

    return res.render('public/course-detail', {
      title: `${course.title} (${course.code})`,
      siteSettings,
      course,
      allCourses: courses,
      wingPrincipal,
      wingFacilities,
      wingGallery,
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
