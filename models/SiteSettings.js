const mongoose = require('mongoose');

const courseItemSchema = new mongoose.Schema({
  code: { type: String, required: true, trim: true, maxlength: 20 },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  classes: { type: String, trim: true, default: '', maxlength: 100 },
  summary: { type: String, trim: true, default: '', maxlength: 500 },
  details: { type: String, trim: true, default: '', maxlength: 2500 },
  vision: { type: String, trim: true, default: '', maxlength: 1000 },
  mission: { type: String, trim: true, default: '', maxlength: 1000 },
  highlights: { type: [String], default: [] },
  branches: { type: [String], default: [] },
  images: { type: [String], default: [] },
  order: { type: Number, default: 0 },
});

const facilityItemSchema = new mongoose.Schema({
  category: {
    type: String,
    enum: ['labs', 'library', 'classrooms', 'stage', 'sports', 'campus', 'other'],
    default: 'campus',
  },
  wing: {
    type: String,
    enum: ['ALL', 'HS', 'HSE', 'VHSE'],
    default: 'ALL',
  },
  title: { type: String, required: true, trim: true, maxlength: 140 },
  description: { type: String, trim: true, default: '', maxlength: 300 },
  details: { type: String, trim: true, default: '', maxlength: 3000 },
  image: { type: String, required: true },
  images: { type: [String], default: [] },
  order: { type: Number, default: 0 },
});

const pillarItemSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 100 },
  description: { type: String, trim: true, default: '', maxlength: 500 },
});

const principalItemSchema = new mongoose.Schema({
  wing: { type: String, required: true, trim: true, maxlength: 20 },
  designation: { type: String, required: true, trim: true, maxlength: 120 },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  qualification: { type: String, trim: true, default: '', maxlength: 160 },
  photo: { type: String, default: '' },
  phone: { type: String, trim: true, default: '', maxlength: 60 },
  email: { type: String, trim: true, default: '', maxlength: 120 },
  message: { type: String, trim: true, default: '', maxlength: 500 },
  order: { type: Number, default: 0 },
});

const clubItemSchema = new mongoose.Schema({
  code: { type: String, required: true, trim: true, maxlength: 20 },
  unitNumber: { type: String, trim: true, default: '', maxlength: 60 },
  category: { type: String, enum: ['unit', 'club'], default: 'club' },
  name: { type: String, required: true, trim: true, maxlength: 140 },
  coordinator: { type: String, trim: true, default: '', maxlength: 120 },
  description: { type: String, trim: true, default: '', maxlength: 1200 },
  activities: { type: [String], default: [] },
  image: { type: String, default: '' },
  order: { type: Number, default: 0 },
});

const officialItemSchema = new mongoose.Schema({
  category: { type: String, enum: ['state', 'education', 'pta', 'ssg', 'other'], default: 'education' },
  designation: { type: String, required: true, trim: true, maxlength: 160 },
  name: { type: String, required: true, trim: true, maxlength: 140 },
  organization: { type: String, trim: true, default: '', maxlength: 160 },
  phone: { type: String, trim: true, default: '', maxlength: 60 },
  email: { type: String, trim: true, default: '', maxlength: 120 },
  message: { type: String, trim: true, default: '', maxlength: 500 },
  photo: { type: String, default: '' },
  showPhoto: { type: Boolean, default: true },
  order: { type: Number, default: 0 },
});

const developerItemSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  role: { type: String, required: true, trim: true, maxlength: 120 },
  department: { type: String, trim: true, default: '', maxlength: 140 },
  photo: { type: String, default: '' },
  link: { type: String, trim: true, default: '', maxlength: 300 },
  order: { type: Number, default: 0 },
});

const siteSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'default',
      unique: true,
    },
    schoolName: {
      type: String,
      default: 'GVHSS Koyilandy',
      trim: true,
    },
    schoolSubtitle: {
      type: String,
      default: 'Govt. Vocational Higher Secondary School',
      trim: true,
    },
    hero: {
      image: { type: String, default: '/images/school-campus.jpg' },
      badge: { type: String, default: 'Koyilandy, Kozhikode' },
      title: { type: String, default: 'Government Vocational Higher Secondary School, Koyilandy' },
      subtitle: {
        type: String,
        default: 'Empowering students through strong academics, practical vocational education, and community spirit.',
      },
      buttonLabel: { type: String, default: 'About Our School' },
      buttonUrl: { type: String, default: '/about' },
    },
    courses: {
      type: [courseItemSchema],
      default: [],
    },
    about: {
      subtitle: {
        type: String,
        default: 'Government Vocational Higher Secondary School, Koyilandy, Kozhikode District, Kerala',
      },
      missionTitle: { type: String, default: 'Our Mission' },
      missionBody: { type: String, default: '' },
      missionBody2: { type: String, default: '' },
      visionTitle: { type: String, default: 'Our Vision' },
      visionBody: { type: String, default: '' },
      visionBody2: { type: String, default: '' },
    },
    pillars: {
      type: [pillarItemSchema],
      default: [],
    },
    principals: {
      type: [principalItemSchema],
      default: [],
    },
    clubs: {
      type: [clubItemSchema],
      default: [],
    },
    officials: {
      type: [officialItemSchema],
      default: [],
    },
    developers: {
      type: [developerItemSchema],
      default: [],
    },
    facilities: {
      type: [facilityItemSchema],
      default: [],
    },
    defaultsSeededV2: {
      type: Boolean,
      default: false,
    },
    defaultsSeededV3: {
      type: Boolean,
      default: false,
    },
    defaultsSeededV4: {
      type: Boolean,
      default: false,
    },
    defaultsSeededV5: {
      type: Boolean,
      default: false,
    },
    defaultsSeededV6: {
      type: Boolean,
      default: false,
    },
    defaultsSeededV7: {
      type: Boolean,
      default: false,
    },
    defaultsSeededV8: {
      type: Boolean,
      default: false,
    },
    defaultsSeededV9: {
      type: Boolean,
      default: false,
    },
    defaultsSeededV10: {
      type: Boolean,
      default: false,
    },
    defaultsSeededV11: {
      type: Boolean,
      default: false,
    },
    defaultsSeededV12: {
      type: Boolean,
      default: false,
    },
    defaultsSeededV13: {
      type: Boolean,
      default: false,
    },
    defaultsSeededV14: {
      type: Boolean,
      default: false,
    },
    codes: {
      establishedYear: { type: String, default: '1924', trim: true },
      schoolCode: { type: String, default: '16046', trim: true },
      hssCode: { type: String, default: '10093', trim: true },
      vhseCode: { type: String, default: '911012', trim: true },
    },
    office: {
      name: { type: String, default: 'GVHSS Koyilandy School Office' },
      address: {
        type: String,
        default: 'Government Vocational Higher Secondary School, Koyilandy, Kozhikode District, Kerala — 673305',
      },
      phone: { type: String, default: 'Update Official Office Number' },
      email: { type: String, default: 'office@gvhsskoyilandy.edu.in' },
      hours: { type: String, default: 'Monday – Friday: 9:30 AM – 4:00 PM' },
    },
    footer: {
      tagline: {
        type: String,
        default:
          'Government Vocational Higher Secondary School, Koyilandy — nurturing academic excellence, vocational readiness, and community values in Kozhikode, Kerala.',
      },
      location: { type: String, default: 'Koyilandy, Kozhikode District, Kerala' },
      developedBy: {
        type: String,
        default: 'Technical Wing, NSS KMCT CEETM Vadakara (Unit No. 713)',
      },
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('SiteSettings', siteSettingsSchema);
