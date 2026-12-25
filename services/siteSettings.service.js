const SiteSettings = require('../models/SiteSettings');
const schoolInfo = require('../config/schoolInfo');

let cachedSettings = null;

function buildDefaultClubs() {
  return [
    {
      code: 'NSS',
      unitNumber: '',
      category: 'unit',
      name: 'National Service Scheme (NSS)',
      coordinator: 'Update Programme Officer Name',
      description: 'Developing personality and civic sense through community service, camps, blood donation drives, and campus clean-up initiatives.',
      activities: ['7-Day Special Camp', 'Blood Donation', 'Campus Greening', 'Social Outreach'],
      image: '/images/club-placeholder.svg',
      order: 1,
    },
    {
      code: 'NCC',
      unitNumber: '',
      category: 'unit',
      name: 'National Cadet Corps (NCC)',
      coordinator: 'Update ANO Name',
      description: 'Building discipline, leadership, patriotism, and physical fitness through regular parades, drills, and training camps.',
      activities: ['Drill & Parade', 'Annual Training Camp', 'Independence Day March', 'Community Awareness'],
      image: '/images/club-placeholder.svg',
      order: 2,
    },
    {
      code: 'SPC',
      unitNumber: '',
      category: 'unit',
      name: 'Student Police Cadet (SPC)',
      coordinator: 'Update CPO Name',
      description: 'Shaping law-abiding, empathetic, and socially committed youth in partnership with Kerala Police.',
      activities: ['Road Safety', 'Anti-Drug Campaign', 'Physical Training', 'Social Service'],
      image: '/images/club-placeholder.svg',
      order: 3,
    },
    {
      code: 'JRC',
      unitNumber: '',
      category: 'unit',
      name: 'Junior Red Cross (JRC)',
      coordinator: 'Update Counsellor Name',
      description: 'Promoting health, first-aid awareness, friendship, and humanitarian service inside and outside the campus.',
      activities: ['First-Aid Training', 'Health Camps', 'Hygiene Awareness'],
      image: '/images/club-placeholder.svg',
      order: 4,
    },
    {
      code: 'SCOUTS',
      unitNumber: '',
      category: 'unit',
      name: 'Scouts & Guides',
      coordinator: 'Update Scout Master / Guide Captain',
      description: 'Encouraging self-reliance, teamwork, outdoor skills, and community responsibility among students.',
      activities: ['Camping', 'Pioneering', 'Service Activities'],
      image: '/images/club-placeholder.svg',
      order: 5,
    },
    {
      code: 'SCI',
      unitNumber: '',
      category: 'club',
      name: 'Science Club',
      coordinator: 'Update Coordinator Name',
      description: 'Fostering scientific temper through experiments, exhibitions, Sasthrolsavam prep, and expert talks.',
      activities: ['Science Fair', 'Quiz Competitions', 'Lab Workshops'],
      image: '/images/club-placeholder.svg',
      order: 6,
    },
    {
      code: 'IT',
      unitNumber: '',
      category: 'club',
      name: 'Little KITEs / IT Club',
      coordinator: 'Update Coordinator Name',
      description: 'Empowering students in coding, digital literacy, animation, hardware, and cyber safety.',
      activities: ['Coding', 'Animation', 'Cyber Safety', 'School Media'],
      image: '/images/club-placeholder.svg',
      order: 7,
    },
    {
      code: 'LIT',
      unitNumber: '',
      category: 'club',
      name: 'Literary & Debate Club',
      coordinator: 'Update Coordinator Name',
      description: 'Nurturing reading, creative writing, elocution, and critical discussion across Malayalam, English, and Hindi.',
      activities: ['Reading Week', 'School Magazine', 'Debates & Essays'],
      image: '/images/club-placeholder.svg',
      order: 8,
    },
    {
      code: 'ECO',
      unitNumber: '',
      category: 'club',
      name: 'Nature & Eco Club',
      coordinator: 'Update Coordinator Name',
      description: 'Inspiring environmental stewardship through vegetable gardening, biodiversity surveys, and zero-waste campus drives.',
      activities: ['Tree Planting', 'Organic Garden', 'Plastic-Free Campus'],
      image: '/images/club-placeholder.svg',
      order: 9,
    },
  ];
}

function buildDefaultOfficials() {
  return [
    {
      category: 'state',
      designation: "Hon'ble Chief Minister",
      name: 'Shri. V. D. Satheesan',
      organization: 'Government of Kerala, Thiruvananthapuram',
      phone: '',
      email: '',
      message: '',
      photo: '/images/official-cm.jpg',
      order: 1,
    },
    {
      category: 'state',
      designation: "Hon'ble Minister for General Education",
      name: 'Adv. N. Samsudheen',
      organization: 'Department of General Education, Government of Kerala',
      phone: '',
      email: '',
      message: '',
      photo: '/images/official-education-minister.png',
      order: 2,
    },
    {
      category: 'education',
      designation: 'Additional Chief Secretary',
      name: 'Mohammed Hanish APM IAS',
      organization: 'General Education Department & Minority Welfare Department, Thiruvananthapuram',
      phone: '',
      email: '',
      message: '',
      photo: '/images/official-hanish.jpg',
      showPhoto: true,
      order: 3,
    },
    {
      category: 'education',
      designation: 'Director of General Education',
      name: 'Shri. Snehil Kumar Singh IAS',
      organization: 'Directorate of General Education (DGE), Thiruvananthapuram',
      phone: '',
      email: '',
      message: '',
      photo: '/images/official-dge.jpg',
      showPhoto: true,
      order: 4,
    },
    {
      category: 'education',
      designation: 'State Project Director',
      name: 'Dr. K. Mohanakumar',
      organization: 'Samagra Shiksha Kerala (SSK), Thiruvananthapuram',
      phone: '',
      email: '',
      message: '',
      photo: '/images/official-mohanakumar.jpg',
      showPhoto: true,
      order: 5,
    },
    {
      category: 'education',
      designation: 'Chief Executive Officer',
      name: 'K. Anvar Sadath',
      organization: 'KITE (Kerala Infrastructure and Technology for Education), Poojappura, Thiruvananthapuram',
      phone: '+91 471 2529800',
      email: '',
      message: '',
      photo: '/images/official-anvar-sadath.jpg',
      showPhoto: true,
      order: 6,
    },
    {
      category: 'education',
      designation: 'Deputy Director of Education (DDE)',
      name: 'DDE Kozhikode Office',
      organization: 'District Level — Kozhikode',
      phone: '0495-2722276',
      email: 'ddekoz.dge@kerala.gov.in',
      message: '',
      photo: '/images/official-placeholder.svg',
      showPhoto: true,
      order: 7,
    },
    {
      category: 'education',
      designation: 'Assistant Educational Officer (AEO)',
      name: 'Manju M K',
      organization: 'AEO Office, Koyilandy',
      phone: '0496-2620448',
      email: 'aeokld.dge@kerala.gov.in',
      message: '',
      photo: '/images/official-placeholder.svg',
      showPhoto: true,
      order: 8,
    },
    {
      category: 'pta',
      designation: 'PTA President',
      name: 'Update Name',
      organization: 'Parent-Teacher Association, GVHSS Koyilandy',
      phone: 'Update Phone',
      email: '',
      message: 'Supporting student welfare and campus development in partnership with teachers and parents.',
      photo: '/images/official-placeholder.svg',
      showPhoto: true,
      order: 9,
    },
    {
      category: 'pta',
      designation: 'PTA Vice President',
      name: 'Update Name',
      organization: 'Parent-Teacher Association, GVHSS Koyilandy',
      phone: 'Update Phone',
      email: '',
      message: '',
      photo: '/images/official-placeholder.svg',
      showPhoto: true,
      order: 10,
    },
    {
      category: 'pta',
      designation: 'PTA Secretary',
      name: 'Update Name',
      organization: 'Parent-Teacher Association, GVHSS Koyilandy',
      phone: 'Update Phone',
      email: '',
      message: '',
      photo: '/images/official-placeholder.svg',
      showPhoto: true,
      order: 11,
    },
    {
      category: 'pta',
      designation: 'MPTA Chairperson',
      name: 'Update Name',
      organization: 'Mother Parent-Teacher Association, GVHSS Koyilandy',
      phone: 'Update Phone',
      email: '',
      message: '',
      photo: '/images/official-placeholder.svg',
      showPhoto: true,
      order: 12,
    },
    {
      category: 'ssg',
      designation: 'SSG Convenor / Chairperson',
      name: 'Update Name',
      organization: 'School Support Group (SSG), GVHSS Koyilandy',
      phone: 'Update Phone',
      email: '',
      message: 'Coordinating academic, mentoring, and community support initiatives.',
      photo: '/images/official-placeholder.svg',
      showPhoto: true,
      order: 13,
    },
    {
      category: 'ssg',
      designation: 'SSG Secretary',
      name: 'Update Name',
      organization: 'School Support Group (SSG), GVHSS Koyilandy',
      phone: '',
      email: '',
      message: '',
      photo: '/images/official-placeholder.svg',
      showPhoto: true,
      order: 14,
    },
    {
      category: 'ssg',
      designation: 'SSG Executive Member',
      name: 'Update Member Name',
      organization: 'School Support Group (SSG)',
      phone: '',
      email: '',
      message: '',
      photo: '',
      showPhoto: false,
      order: 15,
    },
    {
      category: 'other',
      designation: 'SMC Chairperson',
      name: 'Update Name',
      organization: 'School Management Committee, GVHSS Koyilandy',
      phone: '',
      email: '',
      message: 'Community representative supporting public education initiatives at GVHSS Koyilandy.',
      photo: '/images/official-placeholder.svg',
      showPhoto: true,
      order: 16,
    },
    {
      category: 'other',
      designation: 'SMC / Local Body Member',
      name: 'Update Member Name',
      organization: 'Koyilandy Municipality / School Development',
      phone: '',
      email: '',
      message: '',
      photo: '',
      showPhoto: false,
      order: 17,
    },
  ];
}

function buildDefaultDevelopers() {
  return [
    {
      name: 'Update Developer Name',
      role: 'Full-Stack Developer',
      department: 'Technical Wing, NSS Unit No. 713',
      photo: '/images/developer-placeholder.svg',
      link: '',
      order: 1,
    },
    {
      name: 'Update Developer Name',
      role: 'UI / UX & Frontend Developer',
      department: 'Technical Wing, NSS Unit No. 713',
      photo: '/images/developer-placeholder.svg',
      link: '',
      order: 2,
    },
    {
      name: 'Update Developer Name',
      role: 'Database & Cloud Deployment',
      department: 'Technical Wing, NSS Unit No. 713',
      photo: '/images/developer-placeholder.svg',
      link: '',
      order: 3,
    },
  ];
}

const HS_IMAGES = [
  '/images/hs-1.jpg',
  '/images/hs-2.jpg',
  '/images/hs-3.jpg',
];

const HSE_IMAGES = [
  '/images/hse-1.jpg',
  '/images/hse-2.jpg',
  '/images/hse-3.jpg',
];

const VHSE_IMAGES = [
  '/images/vhse-1.jpg',
  '/images/vhse-2.jpg',
  '/images/vhse-3.jpg',
];

const DEFAULT_COURSE_EXTRAS = {
  HS: {
    details:
      'The High School (HS) wing covers Standards 8, 9, and 10 in both Malayalam and English mediums. With strong mentoring, smart classrooms, science & IT labs, and co-curricular clubs (SPC, JRC, Scouts & Guides), students build a solid foundation for SSLC success and lifelong learning.',
    vision:
      'To shape curious, disciplined, and compassionate young learners equipped with strong foundational knowledge and moral values.',
    mission:
      'To deliver inclusive, activity-based High School education in a safe and welcoming environment that nurtures academic growth, creativity, and civic responsibility.',
    highlights: ['Malayalam & English Mediums', 'Dedicated SSLC Mentoring', 'Science & IT Labs', 'SPC, JRC & Scouts & Guides'],
    images: HS_IMAGES,
  },
  HSE: {
    details:
      'The Higher Secondary (HSE) wing offers Plus One and Plus Two (+1, +2) programmes across Science, Commerce, and Humanities. Backed by well-equipped Physics, Chemistry, Biology, and Computer labs, library resources, and focused exam coaching, learners prepare confidently for higher education and competitive exams.',
    vision:
      'To develop intellectually confident, ethically grounded, and socially committed graduates ready for university education and global opportunities.',
    mission:
      'To provide rigorous Higher Secondary instruction, hands-on laboratory learning, career guidance, and holistic development through NSS, NCC, and student clubs.',
    highlights: ['Biology & Computer Science', 'Commerce & Humanities Streams', 'Well-Equipped Science Labs', 'NSS, NCC & Career Guidance'],
    images: HSE_IMAGES,
  },
  VHSE: {
    details:
      'The Vocational Higher Secondary Education (VHSE) wing integrates core Plus One and Plus Two academics with practical, skill-oriented vocational training and on-the-job exposure. Students graduate with both higher-education eligibility and real-world technical competence.',
    vision:
      'To empower youth with industry-relevant vocational skills, entrepreneurial mindset, and strong academic excellence.',
    mission:
      'To blend classroom instruction with hands-on workshop training, practical internships, and value-based mentorship so every learner is career- and college-ready.',
    highlights: ['Practical Vocational Workshops', 'On-the-Job Skill Training', 'Computer & Commerce Trades', 'Higher Study & Career Eligibility'],
    images: VHSE_IMAGES,
  },
};

const CAMPUS_IMAGES = [
  '/images/campus-1.jpg',
  '/images/campus-2.jpg',
  '/images/campus-3.jpg',
  '/images/campus-4.jpg',
  '/images/campus-5.jpg',
  '/images/campus-6.jpg',
  '/images/campus-7.jpg',
  '/images/campus-8.jpg',
];

const STAGE_IMAGES = [
  '/images/stage-1.jpg',
  '/images/stage-2.jpg',
  '/images/stage-3.jpg',
];

function buildDefaultFacilities() {
  return [
    {
      category: 'campus',
      title: 'Main Gate & Campus',
      description: 'Welcoming green campus of GVHSS Koyilandy in the heart of Koyilandy, Kozhikode.',
      image: CAMPUS_IMAGES[0],
      images: CAMPUS_IMAGES,
      order: 1,
    },
    {
      category: 'labs',
      title: 'Science & Computer Labs',
      description: 'Physics, Chemistry, Biology, and IT laboratories supporting practical hands-on learning.',
      image: '/images/facility-placeholder.svg',
      order: 2,
    },
    {
      category: 'library',
      title: 'School Library & Reading Room',
      description: 'Curated academic books, reference volumes, newspapers, and quiet study space for students.',
      image: '/images/library-1.jpg',
      images: ['/images/library-1.jpg', '/images/library-2.jpg'],
      order: 3,
    },
    {
      category: 'classrooms',
      title: 'Smart & Digital Classrooms',
      description: 'Well-ventilated classrooms enhanced with modern projector and digital teaching aids.',
      image: '/images/facility-placeholder.svg',
      order: 4,
    },
    {
      category: 'stage',
      title: 'School Stage & Auditorium',
      description: 'Venue for morning assemblies, arts festivals, science expos, and cultural celebrations.',
      image: STAGE_IMAGES[0],
      images: STAGE_IMAGES,
      order: 5,
    },
    {
      category: 'sports',
      title: 'Playground & Sports Ground',
      description: 'Open ground for athletics, football, NCC/SPC drills, and annual sports meets.',
      image: '/images/facility-placeholder.svg',
      order: 6,
    },
  ];
}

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
    courses: (schoolInfo.courses || []).map((c, idx) => {
      const extra = DEFAULT_COURSE_EXTRAS[String(c.code || '').toUpperCase()] || {};
      return {
        code: c.code,
        title: c.title,
        classes: c.classes,
        summary: c.summary,
        details: extra.details || '',
        vision: extra.vision || '',
        mission: extra.mission || '',
        highlights: extra.highlights || [],
        branches: Array.isArray(c.branches) ? c.branches : [],
        images: Array.isArray(extra.images) ? [...extra.images] : [],
        order: idx,
      };
    }),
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
    clubs: buildDefaultClubs(),
    officials: buildDefaultOfficials(),
    developers: buildDefaultDevelopers(),
    facilities: buildDefaultFacilities(),
    codes: {
      establishedYear: '1924',
      schoolCode: '16046',
      hssCode: '10093',
      vhseCode: '911012',
    },
    defaultsSeededV2: true,
    defaultsSeededV3: true,
    defaultsSeededV4: true,
    defaultsSeededV5: true,
    defaultsSeededV6: true,
    defaultsSeededV7: true,
    defaultsSeededV8: true,
    defaultsSeededV9: true,
    defaultsSeededV10: true,
    defaultsSeededV11: true,
    defaultsSeededV12: true,
    defaultsSeededV13: true,
    defaultsSeededV14: true,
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
      developedBy: 'Technical Wing, NSS KMCT CEETM Vadakara (Unit No. 713)',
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
  } else {
    let changed = false;
    if (!doc.defaultsSeededV2) {
      if (!doc.clubs || doc.clubs.length === 0) {
        doc.clubs = buildDefaultClubs();
      }
      if (!doc.officials || doc.officials.length === 0) {
        doc.officials = buildDefaultOfficials();
      }
      doc.defaultsSeededV2 = true;
      changed = true;
    }
    if (!doc.defaultsSeededV3) {
      if (!doc.developers || doc.developers.length === 0) {
        doc.developers = buildDefaultDevelopers();
      }
      doc.footer.developedBy = 'Technical Wing, NSS KMCT CEETM Vadakara (Unit No. 713)';
      doc.defaultsSeededV3 = true;
      changed = true;
    }
    if (!doc.defaultsSeededV4) {
      if (!doc.facilities || doc.facilities.length === 0) {
        doc.facilities = buildDefaultFacilities();
      }
      if (Array.isArray(doc.courses)) {
        for (const c of doc.courses) {
          const extra = DEFAULT_COURSE_EXTRAS[String(c.code || '').toUpperCase()];
          if (!extra) continue;
          if (!c.details) c.details = extra.details;
          if (!c.vision) c.vision = extra.vision;
          if (!c.mission) c.mission = extra.mission;
          if (!c.highlights || c.highlights.length === 0) c.highlights = extra.highlights;
        }
      }
      doc.defaultsSeededV4 = true;
      changed = true;
    }
    if (!doc.defaultsSeededV5) {
      doc.codes = {
        establishedYear: (doc.codes && doc.codes.establishedYear) || '1924',
        schoolCode: (doc.codes && doc.codes.schoolCode) || '16046',
        hssCode: (doc.codes && doc.codes.hssCode) || '10093',
        vhseCode: (doc.codes && doc.codes.vhseCode) || '911012',
      };
      doc.defaultsSeededV5 = true;
      changed = true;
    }
    if (!doc.defaultsSeededV6) {
      // Refresh State & Department Officials with the supplied Kerala Govt. leadership list
      // while preserving any PTA / Other / SMC members already customized by the admin.
      const keepMembers = (doc.officials || []).filter(
        (o) => o.category === 'pta' || o.category === 'other'
      );
      const newLeaders = buildDefaultOfficials().filter(
        (o) => o.category === 'state' || o.category === 'education'
      );
      doc.officials = [...newLeaders, ...keepMembers];
      doc.defaultsSeededV6 = true;
      changed = true;
    }
    if (!doc.defaultsSeededV7) {
      const hasSsg = (doc.officials || []).some((o) => o.category === 'ssg');
      const hasPtaSec = (doc.officials || []).some(
        (o) => o.category === 'pta' && /secretary/i.test(o.designation || '')
      );
      const defaults = buildDefaultOfficials();
      if (!hasPtaSec) {
        const ptaSec = defaults.find(
          (o) => o.category === 'pta' && /secretary/i.test(o.designation)
        );
        if (ptaSec) doc.officials.push(ptaSec);
      }
      if (!hasSsg) {
        defaults.filter((o) => o.category === 'ssg').forEach((o) => doc.officials.push(o));
      }
      doc.defaultsSeededV7 = true;
      changed = true;
    }
    if (!doc.defaultsSeededV8) {
      if (Array.isArray(doc.facilities)) {
        const lib = doc.facilities.find(
          (f) => f.category === 'library' || /library/i.test(f.title || '')
        );
        if (lib && (!lib.image || lib.image === '/images/facility-placeholder.svg')) {
          lib.image = '/images/library-1.jpg';
          lib.images = ['/images/library-1.jpg', '/images/library-2.jpg'];
        }
      }
      doc.defaultsSeededV8 = true;
      changed = true;
    }
    if (!doc.defaultsSeededV9) {
      if (Array.isArray(doc.facilities)) {
        const campus = doc.facilities.find(
          (f) => f.category === 'campus' || /main gate/i.test(f.title || '')
        );
        if (
          campus &&
          (!campus.image ||
            campus.image === '/images/facility-placeholder.svg' ||
            campus.image === '/images/school-campus.jpg' ||
            (Array.isArray(campus.images) && campus.images.length <= 1))
        ) {
          campus.image = CAMPUS_IMAGES[0];
          campus.images = [...CAMPUS_IMAGES];
        }
      }
      doc.defaultsSeededV9 = true;
      changed = true;
    }
    if (!doc.defaultsSeededV10) {
      if (Array.isArray(doc.facilities)) {
        const stage = doc.facilities.find(
          (f) => f.category === 'stage' || /stage|auditorium/i.test(f.title || '')
        );
        if (stage && (!stage.image || stage.image === '/images/facility-placeholder.svg')) {
          stage.image = STAGE_IMAGES[0];
          stage.images = [...STAGE_IMAGES];
        }
      }
      doc.defaultsSeededV10 = true;
      changed = true;
    }
    if (!doc.defaultsSeededV11) {
      if (Array.isArray(doc.courses)) {
        const hs = doc.courses.find((c) => String(c.code || '').toUpperCase() === 'HS');
        if (hs) {
          const existing = Array.isArray(hs.images) ? hs.images : [];
          hs.images = [...new Set([...existing, ...HS_IMAGES])];
        }
      }
      doc.defaultsSeededV11 = true;
      changed = true;
    }
    if (!doc.defaultsSeededV12) {
      if (Array.isArray(doc.courses)) {
        const hse = doc.courses.find((c) => {
          const code = String(c.code || '').toUpperCase();
          return code === 'HSE' || code === 'HSS';
        });
        if (hse) {
          const existing = Array.isArray(hse.images) ? hse.images : [];
          hse.images = [...new Set([...existing, ...HSE_IMAGES])];
        }
      }
      doc.defaultsSeededV12 = true;
      changed = true;
    }
    if (!doc.defaultsSeededV13) {
      if (Array.isArray(doc.courses)) {
        const vhse = doc.courses.find((c) => String(c.code || '').toUpperCase() === 'VHSE');
        if (vhse) {
          const existing = Array.isArray(vhse.images) ? vhse.images : [];
          vhse.images = [...new Set([...existing, ...VHSE_IMAGES])];
        }
      }
      doc.defaultsSeededV13 = true;
      changed = true;
    }
    if (!doc.defaultsSeededV14) {
      // Strictly update ONLY Department Officials (category === 'education') with verified
      // official images and contact details from Kerala General Education / SSK / KITE portals.
      // Never modify state, PTA, SSG, or other school members already configured by the admin.
      if (Array.isArray(doc.officials)) {
        const isPlaceholderPhoto = (p) => !p || p === '/images/official-placeholder.svg';
        const isPlaceholderText = (t) => !t || /^update\b/i.test(String(t).trim());
        doc.officials.forEach((o) => {
          if (o.category !== 'education') return;
          const desig = String(o.designation || '');
          const name = String(o.name || '');

          if (/additional chief secretary/i.test(desig) || /hanish/i.test(name)) {
            if (isPlaceholderPhoto(o.photo)) o.photo = '/images/official-hanish.jpg';
            if (!o.organization || o.organization === 'General Education Department') {
              o.organization = 'General Education Department & Minority Welfare Department, Thiruvananthapuram';
            }
          } else if (/director of general education/i.test(desig) || /umesh nsk/i.test(name)) {
            if (isPlaceholderPhoto(o.photo)) o.photo = '/images/official-dge.jpg';
            if (isPlaceholderText(name) || /umesh nsk/i.test(name)) {
              o.name = 'Shri. Snehil Kumar Singh IAS';
            }
            if (!o.organization || o.organization === 'Directorate of General Education (DGE)') {
              o.organization = 'Directorate of General Education (DGE), Thiruvananthapuram';
            }
          } else if (/state project director/i.test(desig) || /mohanakumar/i.test(name)) {
            if (isPlaceholderPhoto(o.photo)) o.photo = '/images/official-mohanakumar.jpg';
            if (!o.organization || o.organization === 'Samagra Shiksha Kerala (SSK)') {
              o.organization = 'Samagra Shiksha Kerala (SSK), Thiruvananthapuram';
            }
          } else if (/chief executive officer/i.test(desig) || /anvar sadath/i.test(name)) {
            if (isPlaceholderPhoto(o.photo)) o.photo = '/images/official-anvar-sadath.jpg';
            if (!o.organization || /KITE \(Kerala Infrastructure/i.test(o.organization)) {
              o.organization = 'KITE (Kerala Infrastructure and Technology for Education), Poojappura, Thiruvananthapuram';
            }
            if (!o.phone) o.phone = '+91 471 2529800';
          } else if (/deputy director of education|\bdde\b/i.test(desig)) {
            if (isPlaceholderText(name)) o.name = 'DDE Kozhikode Office';
            if (!o.phone) o.phone = '0495-2722276';
            if (!o.email) o.email = 'ddekoz.dge@kerala.gov.in';
          } else if (/\baeo\b/i.test(desig)) {
            if (isPlaceholderText(name)) {
              o.designation = 'Assistant Educational Officer (AEO)';
              o.name = 'Manju M K';
              o.organization = 'AEO Office, Koyilandy';
            }
            if (!o.phone) o.phone = '0496-2620448';
            if (!o.email) o.email = 'aeokld.dge@kerala.gov.in';
          }
        });
      }
      doc.defaultsSeededV14 = true;
      changed = true;
    }
    if (changed) {
      await doc.save();
      invalidateSiteSettingsCache();
    }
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
