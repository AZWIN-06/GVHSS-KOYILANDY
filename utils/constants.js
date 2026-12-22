const ROLES = {
  ADMIN: 'admin',
  FACULTY: 'faculty',
  STUDENT: 'student',
};

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const ATTENDANCE_STATUS = ['present', 'absent', 'late'];

const REQUEST_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
};

const SLIDE_TYPES = ['achievement', 'general'];

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

const PERIODS = [
  { number: 1, label: 'Period 1', startTime: '09:30', endTime: '10:15' },
  { number: 2, label: 'Period 2', startTime: '10:15', endTime: '11:00' },
  { number: 3, label: 'Period 3', startTime: '11:15', endTime: '12:00' },
  { number: 4, label: 'Period 4', startTime: '12:00', endTime: '12:45' },
  { number: 5, label: 'Period 5', startTime: '13:45', endTime: '14:30' },
  { number: 6, label: 'Period 6', startTime: '14:30', endTime: '15:15' },
  { number: 7, label: 'Period 7', startTime: '15:15', endTime: '16:00' },
];

const STANDARDS = ['8', '9', '10', '+1', '+2'];

const WINGS = [
  { code: 'HS', label: 'High School (HS)' },
  { code: 'HSS', label: 'Higher Secondary (HSS)' },
  { code: 'VHSE', label: 'Vocational Higher Secondary (VHSE)' },
];

const WING_CODES = WINGS.map((w) => w.code);

const STUDENT_EDITABLE_FIELDS = {
  name: 'Full Name',
  phone: 'Phone Number',
  email: 'Email Address',
  parentName: 'Parent / Guardian Name',
  parentPhone: 'Parent Phone Number',
  parentEmail: 'Parent Email',
  address: 'Address',
  bloodGroup: 'Blood Group',
  identificationMark: 'Identification Mark',
  DOB: 'Date of Birth',
};

const FACULTY_EDITABLE_FIELDS = {
  name: 'Full Name',
  phone: 'Phone Number',
  email: 'Email Address',
  address: 'Address',
  bloodGroup: 'Blood Group',
  subjects: 'Subjects (comma-separated)',
  qualifications: 'Qualifications (comma-separated)',
  role: 'Designation / Role',
};

const RESET_TOKEN_EXPIRY_MINUTES = 30;
const INVITE_TOKEN_EXPIRY_MINUTES = 60 * 24; // 24 hours for new account setup

const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

module.exports = {
  ROLES,
  BLOOD_GROUPS,
  ATTENDANCE_STATUS,
  REQUEST_STATUS,
  SLIDE_TYPES,
  DAYS,
  PERIODS,
  STANDARDS,
  WINGS,
  WING_CODES,
  STUDENT_EDITABLE_FIELDS,
  FACULTY_EDITABLE_FIELDS,
  RESET_TOKEN_EXPIRY_MINUTES,
  INVITE_TOKEN_EXPIRY_MINUTES,
  MAX_UPLOAD_SIZE_BYTES,
  ALLOWED_IMAGE_MIMES,
};
