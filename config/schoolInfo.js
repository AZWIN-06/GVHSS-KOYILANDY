// Centralized editable school profile information.
// Replace placeholder names, contacts, and images (in public/images/) with official details.
module.exports = {
  heroImage: '/images/school-campus.jpg',
  courses: [
    {
      code: 'HS',
      title: 'High School',
      classes: 'Standards 8, 9 & 10',
      summary: 'Strong academic foundation across languages, science, mathematics, social science, and IT.',
      branches: ['Malayalam Medium', 'English Medium'],
    },
    {
      code: 'HSE',
      title: 'Higher Secondary',
      classes: 'Plus One & Plus Two (+1, +2)',
      summary: 'University-focused streams preparing learners for higher studies and competitive exams.',
      branches: ['Biology Science', 'Computer Science', 'Commerce', 'Humanities'],
    },
    {
      code: 'VHSE',
      title: 'Vocational Higher Secondary',
      classes: 'Plus One & Plus Two (+1, +2)',
      summary: 'Practical, skill-oriented education combining academics with hands-on vocational training.',
      branches: ['Computer Application / IT', 'Commerce & Office Practice', 'Agriculture / Allied Trades'],
    },
  ],
  principals: [
    {
      wing: 'HSE',
      designation: 'Principal (Higher Secondary)',
      name: 'Update HSE Principal Name',
      qualification: 'M.Sc / M.A, B.Ed, SET',
      photo: '/images/principal-hse.svg',
      phone: 'Update Office / Direct Phone',
      email: 'hse.principal@gvhsskoyilandy.edu.in',
      message: 'Guiding Higher Secondary students toward academic excellence and character.',
    },
    {
      wing: 'HS',
      designation: 'Headmaster / Principal (High School)',
      name: 'Update HS Principal Name',
      qualification: 'B.Sc / M.A, B.Ed',
      photo: '/images/principal-hs.svg',
      phone: 'Update Office / Direct Phone',
      email: 'hs.principal@gvhsskoyilandy.edu.in',
      message: 'Building strong foundational learning, discipline, and curiosity in young minds.',
    },
    {
      wing: 'VHSE',
      designation: 'Principal (Vocational Higher Secondary)',
      name: 'Update VHSE Principal Name',
      qualification: 'M.Tech / M.Sc / M.Com, B.Ed',
      photo: '/images/principal-vhse.svg',
      phone: 'Update Office / Direct Phone',
      email: 'vhse.principal@gvhsskoyilandy.edu.in',
      message: 'Empowering students with practical vocational skills and career readiness.',
    },
  ],
  office: {
    name: 'GVHSS Koyilandy School Office',
    address: 'Government Vocational Higher Secondary School, Koyilandy, Kozhikode District, Kerala — 673305',
    phone: 'Update Official Office Number',
    email: 'office@gvhsskoyilandy.edu.in',
    hours: 'Monday – Friday: 9:30 AM – 4:00 PM',
  },
};
