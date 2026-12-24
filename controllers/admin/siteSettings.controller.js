const {
  getOrCreateSiteSettingsDoc,
  invalidateSiteSettingsCache,
} = require('../../services/siteSettings.service');
const { parseCommaList, safeUnlinkPublicFile } = require('../../utils/helpers');

const VALID_TABS = new Set(['hero', 'courses', 'about', 'principals', 'clubs', 'officials', 'facilities', 'developers', 'contact']);

function getTab(req) {
  const t = String(req.query.tab || req.body.tab || 'hero').toLowerCase();
  return VALID_TABS.has(t) ? t : 'hero';
}

async function renderSettings(req, res, next) {
  try {
    const settingsDoc = await getOrCreateSiteSettingsDoc();
    const settings = settingsDoc.toObject();
    const activeTab = getTab(req);

    res.render('admin/site-settings/index', {
      title: 'Public Website Settings',
      settings,
      activeTab,
    });
  } catch (err) {
    next(err);
  }
}

async function updateHero(req, res, next) {
  const uploaded = req.file ? (req.file.publicUrl || `/uploads/site/${req.file.filename}`) : null;
  try {
    const doc = await getOrCreateSiteSettingsDoc();
    const oldImage = doc.hero.image;

    doc.schoolName = String(req.body.schoolName || doc.schoolName).trim() || 'GVHSS Koyilandy';
    doc.schoolSubtitle = String(req.body.schoolSubtitle || '').trim();
    doc.hero.badge = String(req.body.badge || '').trim();
    doc.hero.title = String(req.body.title || '').trim();
    doc.hero.subtitle = String(req.body.subtitle || '').trim();
    doc.hero.buttonLabel = String(req.body.buttonLabel || '').trim();
    doc.hero.buttonUrl = String(req.body.buttonUrl || '/about').trim() || '/about';

    if (uploaded) {
      doc.hero.image = uploaded;
    }

    await doc.save();
    invalidateSiteSettingsCache();

    if (uploaded && oldImage && oldImage.startsWith('/uploads/')) {
      safeUnlinkPublicFile(oldImage);
    }

    req.flash('success', 'Hero banner and school branding updated.');
    return res.redirect('/admin/site-settings?tab=hero');
  } catch (err) {
    if (uploaded) safeUnlinkPublicFile(uploaded);
    return next(err);
  }
}

async function updateAbout(req, res, next) {
  try {
    const doc = await getOrCreateSiteSettingsDoc();

    doc.about.subtitle = String(req.body.subtitle || '').trim();
    doc.about.missionTitle = String(req.body.missionTitle || 'Our Mission').trim();
    doc.about.missionBody = String(req.body.missionBody || '').trim();
    doc.about.missionBody2 = String(req.body.missionBody2 || '').trim();
    doc.about.visionTitle = String(req.body.visionTitle || 'Our Vision').trim();
    doc.about.visionBody = String(req.body.visionBody || '').trim();
    doc.about.visionBody2 = String(req.body.visionBody2 || '').trim();

    await doc.save();
    invalidateSiteSettingsCache();

    req.flash('success', 'About page Mission & Vision updated.');
    return res.redirect('/admin/site-settings?tab=about');
  } catch (err) {
    return next(err);
  }
}

async function updateContactAndFooter(req, res, next) {
  try {
    const doc = await getOrCreateSiteSettingsDoc();

    doc.office.name = String(req.body.officeName || '').trim();
    doc.office.phone = String(req.body.officePhone || '').trim();
    doc.office.email = String(req.body.officeEmail || '').trim();
    doc.office.hours = String(req.body.officeHours || '').trim();
    doc.office.address = String(req.body.officeAddress || '').trim();

    doc.footer.tagline = String(req.body.footerTagline || '').trim();
    doc.footer.location = String(req.body.footerLocation || '').trim();
    doc.footer.developedBy = String(
      req.body.developedBy || 'Technical Wing, NSS KMCT CEETM Vadakara (Unit No. 713)'
    ).trim();

    if (!doc.codes) doc.codes = {};
    doc.codes.establishedYear = String(req.body.establishedYear || '1924').trim();
    doc.codes.schoolCode = String(req.body.schoolCode || '16046').trim();
    doc.codes.hssCode = String(req.body.hssCode || '10093').trim();
    doc.codes.vhseCode = String(req.body.vhseCode || '911012').trim();

    await doc.save();
    invalidateSiteSettingsCache();

    req.flash('success', 'Office contact details and footer updated.');
    return res.redirect('/admin/site-settings?tab=contact');
  } catch (err) {
    return next(err);
  }
}

// ===== Courses CRUD =====
async function createCourse(req, res, next) {
  try {
    const doc = await getOrCreateSiteSettingsDoc();
    const code = String(req.body.code || '').trim().toUpperCase();
    const title = String(req.body.title || '').trim();

    if (!code || !title) {
      req.flash('error', 'Course code and title are required.');
      return res.redirect('/admin/site-settings?tab=courses');
    }

    doc.courses.push({
      code,
      title,
      classes: String(req.body.classes || '').trim(),
      summary: String(req.body.summary || '').trim(),
      details: String(req.body.details || '').trim(),
      vision: String(req.body.vision || '').trim(),
      mission: String(req.body.mission || '').trim(),
      highlights: parseCommaList(req.body.highlights),
      branches: parseCommaList(req.body.branches),
      order: Number(req.body.order) || doc.courses.length,
    });

    await doc.save();
    invalidateSiteSettingsCache();
    req.flash('success', `Course "${title}" added.`);
    return res.redirect('/admin/site-settings?tab=courses');
  } catch (err) {
    return next(err);
  }
}

async function updateCourse(req, res, next) {
  try {
    const doc = await getOrCreateSiteSettingsDoc();
    const item = doc.courses.id(req.params.courseId);
    if (!item) {
      req.flash('error', 'Course not found.');
      return res.redirect('/admin/site-settings?tab=courses');
    }

    item.code = String(req.body.code || item.code).trim().toUpperCase();
    item.title = String(req.body.title || item.title).trim();
    item.classes = String(req.body.classes || '').trim();
    item.summary = String(req.body.summary || '').trim();
    item.details = String(req.body.details || '').trim();
    item.vision = String(req.body.vision || '').trim();
    item.mission = String(req.body.mission || '').trim();
    item.highlights = parseCommaList(req.body.highlights);
    item.branches = parseCommaList(req.body.branches);
    item.order = Number(req.body.order) || 0;

    await doc.save();
    invalidateSiteSettingsCache();
    req.flash('success', `Course "${item.title}" updated.`);
    return res.redirect('/admin/site-settings?tab=courses');
  } catch (err) {
    return next(err);
  }
}

async function deleteCourse(req, res, next) {
  try {
    const doc = await getOrCreateSiteSettingsDoc();
    const item = doc.courses.id(req.params.courseId);
    if (!item) {
      req.flash('error', 'Course not found.');
      return res.redirect('/admin/site-settings?tab=courses');
    }
    const title = item.title;
    item.deleteOne();
    await doc.save();
    invalidateSiteSettingsCache();
    req.flash('success', `Course "${title}" deleted.`);
    return res.redirect('/admin/site-settings?tab=courses');
  } catch (err) {
    return next(err);
  }
}

// ===== About Pillars CRUD =====
async function createPillar(req, res, next) {
  try {
    const doc = await getOrCreateSiteSettingsDoc();
    const title = String(req.body.title || '').trim();
    if (!title) {
      req.flash('error', 'Pillar title is required.');
      return res.redirect('/admin/site-settings?tab=about');
    }
    doc.pillars.push({
      title,
      description: String(req.body.description || '').trim(),
    });
    await doc.save();
    invalidateSiteSettingsCache();
    req.flash('success', `Highlight "${title}" added.`);
    return res.redirect('/admin/site-settings?tab=about');
  } catch (err) {
    return next(err);
  }
}

async function updatePillar(req, res, next) {
  try {
    const doc = await getOrCreateSiteSettingsDoc();
    const item = doc.pillars.id(req.params.pillarId);
    if (!item) {
      req.flash('error', 'Highlight not found.');
      return res.redirect('/admin/site-settings?tab=about');
    }
    item.title = String(req.body.title || item.title).trim();
    item.description = String(req.body.description || '').trim();
    await doc.save();
    invalidateSiteSettingsCache();
    req.flash('success', `Highlight "${item.title}" updated.`);
    return res.redirect('/admin/site-settings?tab=about');
  } catch (err) {
    return next(err);
  }
}

async function deletePillar(req, res, next) {
  try {
    const doc = await getOrCreateSiteSettingsDoc();
    const item = doc.pillars.id(req.params.pillarId);
    if (!item) {
      req.flash('error', 'Highlight not found.');
      return res.redirect('/admin/site-settings?tab=about');
    }
    item.deleteOne();
    await doc.save();
    invalidateSiteSettingsCache();
    req.flash('success', 'Highlight deleted.');
    return res.redirect('/admin/site-settings?tab=about');
  } catch (err) {
    return next(err);
  }
}

// ===== Principals CRUD =====
async function createPrincipal(req, res, next) {
  const uploaded = req.file ? (req.file.publicUrl || `/uploads/site/${req.file.filename}`) : '';
  try {
    const doc = await getOrCreateSiteSettingsDoc();
    const name = String(req.body.name || '').trim();
    const designation = String(req.body.designation || '').trim();
    const wing = String(req.body.wing || '').trim().toUpperCase();

    if (!name || !designation || !wing) {
      if (uploaded) safeUnlinkPublicFile(uploaded);
      req.flash('error', 'Wing, designation, and name are required for a principal.');
      return res.redirect('/admin/site-settings?tab=principals');
    }
    if (!uploaded) {
      req.flash('error', 'Please upload a portrait photo for the principal.');
      return res.redirect('/admin/site-settings?tab=principals');
    }

    doc.principals.push({
      wing,
      designation,
      name,
      qualification: String(req.body.qualification || '').trim(),
      phone: String(req.body.phone || '').trim(),
      email: String(req.body.email || '').trim(),
      message: String(req.body.message || '').trim(),
      photo: uploaded,
      order: Number(req.body.order) || doc.principals.length,
    });

    await doc.save();
    invalidateSiteSettingsCache();
    req.flash('success', `Principal "${name}" (${wing}) added.`);
    return res.redirect('/admin/site-settings?tab=principals');
  } catch (err) {
    if (uploaded) safeUnlinkPublicFile(uploaded);
    return next(err);
  }
}

async function updatePrincipal(req, res, next) {
  const uploaded = req.file ? (req.file.publicUrl || `/uploads/site/${req.file.filename}`) : '';
  try {
    const doc = await getOrCreateSiteSettingsDoc();
    const item = doc.principals.id(req.params.principalId);
    if (!item) {
      if (uploaded) safeUnlinkPublicFile(uploaded);
      req.flash('error', 'Principal record not found.');
      return res.redirect('/admin/site-settings?tab=principals');
    }

    const oldPhoto = item.photo;
    item.wing = String(req.body.wing || item.wing).trim().toUpperCase();
    item.designation = String(req.body.designation || item.designation).trim();
    item.name = String(req.body.name || item.name).trim();
    item.qualification = String(req.body.qualification || '').trim();
    item.phone = String(req.body.phone || '').trim();
    item.email = String(req.body.email || '').trim();
    item.message = String(req.body.message || '').trim();
    item.order = Number(req.body.order) || 0;
    if (uploaded) {
      item.photo = uploaded;
    }

    await doc.save();
    invalidateSiteSettingsCache();

    if (uploaded && oldPhoto && oldPhoto.startsWith('/uploads/')) {
      safeUnlinkPublicFile(oldPhoto);
    }

    req.flash('success', `Principal "${item.name}" (${item.wing}) updated.`);
    return res.redirect('/admin/site-settings?tab=principals');
  } catch (err) {
    if (uploaded) safeUnlinkPublicFile(uploaded);
    return next(err);
  }
}

async function deletePrincipal(req, res, next) {
  try {
    const doc = await getOrCreateSiteSettingsDoc();
    const item = doc.principals.id(req.params.principalId);
    if (!item) {
      req.flash('error', 'Principal record not found.');
      return res.redirect('/admin/site-settings?tab=principals');
    }
    const oldPhoto = item.photo;
    const name = item.name;
    item.deleteOne();
    await doc.save();
    invalidateSiteSettingsCache();
    if (oldPhoto && oldPhoto.startsWith('/uploads/')) {
      safeUnlinkPublicFile(oldPhoto);
    }
    req.flash('success', `Principal "${name}" deleted.`);
    return res.redirect('/admin/site-settings?tab=principals');
  } catch (err) {
    return next(err);
  }
}

// ===== Clubs & Units (NSS / NCC / SPC / JRC / Clubs) CRUD =====
async function createClub(req, res, next) {
  const uploaded = req.file ? (req.file.publicUrl || `/uploads/site/${req.file.filename}`) : '';
  try {
    const doc = await getOrCreateSiteSettingsDoc();
    const code = String(req.body.code || '').trim().toUpperCase();
    const name = String(req.body.name || '').trim();
    const category = req.body.category === 'unit' ? 'unit' : 'club';

    if (!code || !name) {
      if (uploaded) safeUnlinkPublicFile(uploaded);
      req.flash('error', 'Code and name are required for a club or unit.');
      return res.redirect('/admin/site-settings?tab=clubs');
    }
    if (!uploaded) {
      req.flash('error', 'Please upload an image/logo for the club or unit.');
      return res.redirect('/admin/site-settings?tab=clubs');
    }

    doc.clubs.push({
      code,
      category,
      name,
      coordinator: String(req.body.coordinator || '').trim(),
      description: String(req.body.description || '').trim(),
      activities: parseCommaList(req.body.activities),
      image: uploaded,
      order: Number(req.body.order) || doc.clubs.length,
    });

    await doc.save();
    invalidateSiteSettingsCache();
    req.flash('success', `"${name}" added to Clubs & Units.`);
    return res.redirect('/admin/site-settings?tab=clubs');
  } catch (err) {
    if (uploaded) safeUnlinkPublicFile(uploaded);
    return next(err);
  }
}

async function updateClub(req, res, next) {
  const uploaded = req.file ? (req.file.publicUrl || `/uploads/site/${req.file.filename}`) : '';
  try {
    const doc = await getOrCreateSiteSettingsDoc();
    const item = doc.clubs.id(req.params.clubId);
    if (!item) {
      if (uploaded) safeUnlinkPublicFile(uploaded);
      req.flash('error', 'Club or unit not found.');
      return res.redirect('/admin/site-settings?tab=clubs');
    }

    const oldImage = item.image;
    item.code = String(req.body.code || item.code).trim().toUpperCase();
    item.category = req.body.category === 'unit' ? 'unit' : 'club';
    item.name = String(req.body.name || item.name).trim();
    item.coordinator = String(req.body.coordinator || '').trim();
    item.description = String(req.body.description || '').trim();
    item.activities = parseCommaList(req.body.activities);
    item.order = Number(req.body.order) || 0;
    if (uploaded) {
      item.image = uploaded;
    }

    await doc.save();
    invalidateSiteSettingsCache();

    if (uploaded && oldImage && oldImage.startsWith('/uploads/')) {
      safeUnlinkPublicFile(oldImage);
    }

    req.flash('success', `"${item.name}" updated.`);
    return res.redirect('/admin/site-settings?tab=clubs');
  } catch (err) {
    if (uploaded) safeUnlinkPublicFile(uploaded);
    return next(err);
  }
}

async function deleteClub(req, res, next) {
  try {
    const doc = await getOrCreateSiteSettingsDoc();
    const item = doc.clubs.id(req.params.clubId);
    if (!item) {
      req.flash('error', 'Club or unit not found.');
      return res.redirect('/admin/site-settings?tab=clubs');
    }
    const oldImage = item.image;
    const name = item.name;
    item.deleteOne();
    await doc.save();
    invalidateSiteSettingsCache();
    if (oldImage && oldImage.startsWith('/uploads/')) {
      safeUnlinkPublicFile(oldImage);
    }
    req.flash('success', `"${name}" deleted.`);
    return res.redirect('/admin/site-settings?tab=clubs');
  } catch (err) {
    return next(err);
  }
}

// ===== Education Officials, PTA & Other Members CRUD =====
async function createOfficial(req, res, next) {
  const uploaded = req.file ? (req.file.publicUrl || `/uploads/site/${req.file.filename}`) : '';
  try {
    const doc = await getOrCreateSiteSettingsDoc();
    const name = String(req.body.name || '').trim();
    const designation = String(req.body.designation || '').trim();
    const category = ['state', 'education', 'pta', 'ssg', 'other'].includes(req.body.category)
      ? req.body.category
      : 'education';
    const showPhoto = req.body.showPhoto === 'on' || req.body.showPhoto === 'true';

    if (!name || !designation) {
      if (uploaded) safeUnlinkPublicFile(uploaded);
      req.flash('error', 'Designation and name are required.');
      return res.redirect('/admin/site-settings?tab=officials');
    }
    // Only require a profile photo for main/key role persons (President, Secretary, Minister, etc.)
    if (showPhoto && !uploaded) {
      req.flash('error', 'Profile photo is required for key role persons (uncheck "Key Role — Show Photo" for general members).');
      return res.redirect('/admin/site-settings?tab=officials');
    }

    doc.officials.push({
      category,
      designation,
      name,
      organization: String(req.body.organization || '').trim(),
      phone: String(req.body.phone || '').trim(),
      email: String(req.body.email || '').trim(),
      message: String(req.body.message || '').trim(),
      photo: uploaded || '',
      showPhoto,
      order: Number(req.body.order) || doc.officials.length,
    });

    await doc.save();
    invalidateSiteSettingsCache();
    req.flash('success', `"${name}" added to Officials & PTA.`);
    return res.redirect('/admin/site-settings?tab=officials');
  } catch (err) {
    if (uploaded) safeUnlinkPublicFile(uploaded);
    return next(err);
  }
}

async function updateOfficial(req, res, next) {
  const uploaded = req.file ? (req.file.publicUrl || `/uploads/site/${req.file.filename}`) : '';
  try {
    const doc = await getOrCreateSiteSettingsDoc();
    const item = doc.officials.id(req.params.officialId);
    if (!item) {
      if (uploaded) safeUnlinkPublicFile(uploaded);
      req.flash('error', 'Member not found.');
      return res.redirect('/admin/site-settings?tab=officials');
    }

    const oldPhoto = item.photo;
    item.category = ['state', 'education', 'pta', 'ssg', 'other'].includes(req.body.category)
      ? req.body.category
      : item.category;
    item.designation = String(req.body.designation || item.designation).trim();
    item.name = String(req.body.name || item.name).trim();
    item.organization = String(req.body.organization || '').trim();
    item.phone = String(req.body.phone || '').trim();
    item.email = String(req.body.email || '').trim();
    item.message = String(req.body.message || '').trim();
    item.showPhoto = req.body.showPhoto === 'on' || req.body.showPhoto === 'true';
    item.order = Number(req.body.order) || 0;
    if (uploaded) {
      item.photo = uploaded;
    }

    await doc.save();
    invalidateSiteSettingsCache();

    if (uploaded && oldPhoto && oldPhoto.startsWith('/uploads/')) {
      safeUnlinkPublicFile(oldPhoto);
    }

    req.flash('success', `"${item.name}" updated.`);
    return res.redirect('/admin/site-settings?tab=officials');
  } catch (err) {
    if (uploaded) safeUnlinkPublicFile(uploaded);
    return next(err);
  }
}

async function deleteOfficial(req, res, next) {
  try {
    const doc = await getOrCreateSiteSettingsDoc();
    const item = doc.officials.id(req.params.officialId);
    if (!item) {
      req.flash('error', 'Member not found.');
      return res.redirect('/admin/site-settings?tab=officials');
    }
    const oldPhoto = item.photo;
    const name = item.name;
    item.deleteOne();
    await doc.save();
    invalidateSiteSettingsCache();
    if (oldPhoto && oldPhoto.startsWith('/uploads/')) {
      safeUnlinkPublicFile(oldPhoto);
    }
    req.flash('success', `"${name}" deleted.`);
    return res.redirect('/admin/site-settings?tab=officials');
  } catch (err) {
    return next(err);
  }
}

// ===== Developers / NSS Unit 713 Credits CRUD =====
async function createDeveloper(req, res, next) {
  const uploaded = req.file ? (req.file.publicUrl || `/uploads/site/${req.file.filename}`) : '';
  try {
    const doc = await getOrCreateSiteSettingsDoc();
    const name = String(req.body.name || '').trim();
    const role = String(req.body.role || '').trim();

    if (!name || !role) {
      if (uploaded) safeUnlinkPublicFile(uploaded);
      req.flash('error', 'Developer name and role are required.');
      return res.redirect('/admin/site-settings?tab=developers');
    }
    if (!uploaded) {
      req.flash('error', 'Please upload a photo for the developer.');
      return res.redirect('/admin/site-settings?tab=developers');
    }

    const rawLink = String(req.body.link || '').trim();
    const safeLink = rawLink && /^https?:\/\//i.test(rawLink) ? rawLink : '';

    doc.developers.push({
      name,
      role,
      department: String(req.body.department || 'Technical Wing, NSS Unit No. 713').trim(),
      link: safeLink,
      photo: uploaded,
      order: Number(req.body.order) || doc.developers.length + 1,
    });

    await doc.save();
    invalidateSiteSettingsCache();
    req.flash('success', `Developer "${name}" added.`);
    return res.redirect('/admin/site-settings?tab=developers');
  } catch (err) {
    if (uploaded) safeUnlinkPublicFile(uploaded);
    return next(err);
  }
}

async function updateDeveloper(req, res, next) {
  const uploaded = req.file ? (req.file.publicUrl || `/uploads/site/${req.file.filename}`) : '';
  try {
    const doc = await getOrCreateSiteSettingsDoc();
    const item = doc.developers.id(req.params.developerId);
    if (!item) {
      if (uploaded) safeUnlinkPublicFile(uploaded);
      req.flash('error', 'Developer entry not found.');
      return res.redirect('/admin/site-settings?tab=developers');
    }

    const oldPhoto = item.photo;
    const rawLink = String(req.body.link || '').trim();
    const safeLink = rawLink && /^https?:\/\//i.test(rawLink) ? rawLink : '';

    item.name = String(req.body.name || item.name).trim();
    item.role = String(req.body.role || item.role).trim();
    item.department = String(req.body.department || '').trim();
    item.link = safeLink;
    item.order = Number(req.body.order) || 0;
    if (uploaded) {
      item.photo = uploaded;
    }

    await doc.save();
    invalidateSiteSettingsCache();
    if (uploaded && oldPhoto && oldPhoto.startsWith('/uploads/')) {
      safeUnlinkPublicFile(oldPhoto);
    }

    req.flash('success', `Developer "${item.name}" updated.`);
    return res.redirect('/admin/site-settings?tab=developers');
  } catch (err) {
    if (uploaded) safeUnlinkPublicFile(uploaded);
    return next(err);
  }
}

async function deleteDeveloper(req, res, next) {
  try {
    const doc = await getOrCreateSiteSettingsDoc();
    const item = doc.developers.id(req.params.developerId);
    if (!item) {
      req.flash('error', 'Developer entry not found.');
      return res.redirect('/admin/site-settings?tab=developers');
    }
    const oldPhoto = item.photo;
    const name = item.name;
    item.deleteOne();
    await doc.save();
    invalidateSiteSettingsCache();
    if (oldPhoto && oldPhoto.startsWith('/uploads/')) {
      safeUnlinkPublicFile(oldPhoto);
    }
    req.flash('success', `Developer "${name}" deleted.`);
    return res.redirect('/admin/site-settings?tab=developers');
  } catch (err) {
    return next(err);
  }
}

// ===== Campus Facilities Gallery CRUD =====
const FACILITY_CATEGORIES = ['labs', 'library', 'classrooms', 'stage', 'sports', 'campus', 'other'];

async function createFacility(req, res, next) {
  const uploaded = req.file ? (req.file.publicUrl || `/uploads/site/${req.file.filename}`) : '';
  try {
    const doc = await getOrCreateSiteSettingsDoc();
    const title = String(req.body.title || '').trim();
    const category = FACILITY_CATEGORIES.includes(req.body.category) ? req.body.category : 'campus';

    if (!title) {
      if (uploaded) safeUnlinkPublicFile(uploaded);
      req.flash('error', 'Facility title is required.');
      return res.redirect('/admin/site-settings?tab=facilities');
    }
    if (!uploaded) {
      req.flash('error', 'Please upload a photo of the facility.');
      return res.redirect('/admin/site-settings?tab=facilities');
    }

    doc.facilities.push({
      category,
      title,
      description: String(req.body.description || '').trim(),
      details: String(req.body.details || '').trim(),
      image: uploaded,
      order: Number(req.body.order) || doc.facilities.length + 1,
    });

    await doc.save();
    invalidateSiteSettingsCache();
    req.flash('success', `Facility "${title}" added.`);
    return res.redirect('/admin/site-settings?tab=facilities');
  } catch (err) {
    if (uploaded) safeUnlinkPublicFile(uploaded);
    return next(err);
  }
}

async function updateFacility(req, res, next) {
  const uploaded = req.file ? (req.file.publicUrl || `/uploads/site/${req.file.filename}`) : '';
  try {
    const doc = await getOrCreateSiteSettingsDoc();
    const item = doc.facilities.id(req.params.facilityId);
    if (!item) {
      if (uploaded) safeUnlinkPublicFile(uploaded);
      req.flash('error', 'Facility not found.');
      return res.redirect('/admin/site-settings?tab=facilities');
    }

    const oldImage = item.image;
    item.category = FACILITY_CATEGORIES.includes(req.body.category) ? req.body.category : item.category;
    item.title = String(req.body.title || item.title).trim();
    item.description = String(req.body.description || '').trim();
    item.details = String(req.body.details || '').trim();
    item.order = Number(req.body.order) || 0;
    if (uploaded) {
      item.image = uploaded;
    }

    await doc.save();
    invalidateSiteSettingsCache();
    if (uploaded && oldImage && oldImage.startsWith('/uploads/')) {
      safeUnlinkPublicFile(oldImage);
    }

    req.flash('success', `Facility "${item.title}" updated.`);
    return res.redirect('/admin/site-settings?tab=facilities');
  } catch (err) {
    if (uploaded) safeUnlinkPublicFile(uploaded);
    return next(err);
  }
}

async function deleteFacility(req, res, next) {
  try {
    const doc = await getOrCreateSiteSettingsDoc();
    const item = doc.facilities.id(req.params.facilityId);
    if (!item) {
      req.flash('error', 'Facility not found.');
      return res.redirect('/admin/site-settings?tab=facilities');
    }
    const oldImage = item.image;
    const title = item.title;
    item.deleteOne();
    await doc.save();
    invalidateSiteSettingsCache();
    if (oldImage && oldImage.startsWith('/uploads/')) {
      safeUnlinkPublicFile(oldImage);
    }
    req.flash('success', `Facility "${title}" deleted.`);
    return res.redirect('/admin/site-settings?tab=facilities');
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  renderSettings,
  updateHero,
  updateAbout,
  updateContactAndFooter,
  createCourse,
  updateCourse,
  deleteCourse,
  createPillar,
  updatePillar,
  deletePillar,
  createPrincipal,
  updatePrincipal,
  deletePrincipal,
  createClub,
  updateClub,
  deleteClub,
  createOfficial,
  updateOfficial,
  deleteOfficial,
  createDeveloper,
  updateDeveloper,
  deleteDeveloper,
  createFacility,
  updateFacility,
  deleteFacility,
};
