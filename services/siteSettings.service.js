const SiteSettings = require('../models/SiteSettings');
const schoolInfo = require('../config/schoolInfo');

let cachedSettings = null;

function buildDefaultSettingsData() {
  return {
    key: 'default',
    schoolName: 'GVHSS Koyilandy',
    schoolSubtitle: 'Govt. Vocational Higher Secondary School',
    hero: {
      image: schoolInfo.heroImage || '/images/school-campus.jpg',
      badge: 'Koyilandy, Kozhikode',
      title: 'Government Vocational Higher Secondary School, Koyilandy',
      subtitle: 'Empowering students through strong academics, practical vocational education, and community spirit.',
      buttonLabel: 'About Our School',
      buttonUrl: '/about',
    },
    courses: (schoolInfo.courses || []).map((c, idx) => ({
      code: c.code,
      title: c.title,
      classes: c.classes,
      summary: c.summary,
      branches: Array.isArray(c.branches) ? c.branches : [],
      order: idx,
    })),
    about: {
      subtitle: 'Government Vocational Higher Secondary School, Koyilandy, Kozhikode District, Kerala',
      missionTitle: 'Our Mission',
      missionBody:
        'GVHSS Koyilandy is committed to delivering inclusive, high-quality public education that blends strong academic foundations with practical vocational training, equipping every learner to succeed in higher education, careers, and civic life.',
      missionBody2:
        'Located in the coastal town of Koyilandy in Kozhikode district, our school brings together dedicated teachers, supportive parents, and curious students in a safe, disciplined, and welcoming campus.',
      visionTitle: 'Our Vision',
      visionBody:
        'To nurture confident, skilled, and socially responsible citizens by creating a vibrant learning community that champions academic excellence, vocational innovation, ethical values, and lifelong curiosity.',
      visionBody2:
        'We envision every student graduating with the knowledge, practical competence, and compassion needed to contribute meaningfully to society.',
    },
    pillars: [
      {
        title: 'Academic Excellence',
        description:
          'Structured curriculum across High School and Higher Secondary streams supported by continuous mentorship.',
      },
      {
        title: 'Vocational Training',
        description:
          'Skill-oriented workshops and labs helping students build real-world technical competence and employability.',
      },
      {
        title: 'Holistic Growth',
        description:
          'Active NSS, sports, arts, science club, and community outreach initiatives shaping responsible citizens.',
      },
    ],
    principals: (schoolInfo.principals || []).map((p, idx) => ({
      wing: p.wing,
      designation: p.designation,
      name: p.name,
      qualification: p.qualification || '',
      photo: p.photo || '',
      phone: p.phone || '',
      email: p.email || '',
      message: p.message || '',
      order: idx,
    })),
    office: {
      name: schoolInfo.office.name,
      address: schoolInfo.office.address,
      phone: schoolInfo.office.phone,
      email: schoolInfo.office.email,
      hours: schoolInfo.office.hours,
    },
    footer: {
      tagline:
        'Government Vocational Higher Secondary School, Koyilandy — nurturing academic excellence, vocational readiness, and community values in Kozhikode, Kerala.',
      location: 'Koyilandy, Kozhikode District, Kerala',
      developedBy: 'KMCT CEETM NSS UNIT 713',
    },
  };
}

function invalidateSiteSettingsCache() {
  cachedSettings = null;
}

async function getOrCreateSiteSettingsDoc() {
  let doc = await SiteSettings.findOne({ key: 'default' });
  if (!doc) {
    doc = await SiteSettings.create(buildDefaultSettingsData());
    invalidateSiteSettingsCache();
  }
  return doc;
}

async function getSiteSettings() {
  if (cachedSettings) return cachedSettings;
  try {
    const doc = await getOrCreateSiteSettingsDoc();
    cachedSettings = doc.toObject();
    return cachedSettings;
  } catch (err) {
    console.warn('[SiteSettings] Falling back to defaults:', err.message);
    return buildDefaultSettingsData();
  }
}

module.exports = {
  buildDefaultSettingsData,
  getOrCreateSiteSettingsDoc,
  getSiteSettings,
  invalidateSiteSettingsCache,
};
