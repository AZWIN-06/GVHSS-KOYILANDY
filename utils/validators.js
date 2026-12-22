const { body } = require('express-validator');
const {
  BLOOD_GROUPS,
  DAYS,
  SLIDE_TYPES,
  WING_CODES,
  STUDENT_EDITABLE_FIELDS,
  FACULTY_EDITABLE_FIELDS,
} = require('./constants');

const loginValidation = [
  body('email').trim().isEmail().withMessage('Please enter a valid email address.').toLowerCase(),
  body('password').notEmpty().withMessage('Password is required.'),
];

const forgotPasswordValidation = [
  body('email').trim().isEmail().withMessage('Please enter a valid email address.').toLowerCase(),
];

const resetPasswordValidation = [
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long.')
    .matches(/[A-Za-z]/)
    .withMessage('Password must contain at least one letter.')
    .matches(/[0-9]/)
    .withMessage('Password must contain at least one number.'),
  body('confirmPassword').custom((value, { req }) => {
    if (value !== req.body.password) {
      throw new Error('Passwords do not match.');
    }
    return true;
  }),
];

const studentValidation = [
  body('admissionNo').trim().notEmpty().withMessage('Admission number is required.').isLength({ max: 30 }),
  body('name').trim().notEmpty().withMessage('Student name is required.').isLength({ max: 120 }),
  body('email').trim().isEmail().withMessage('Valid student email is required.').normalizeEmail(),
  body('phone').optional({ checkFalsy: true }).trim().isLength({ max: 20 }),
  body('parentName').optional({ checkFalsy: true }).trim().isLength({ max: 120 }),
  body('parentPhone').optional({ checkFalsy: true }).trim().isLength({ max: 20 }),
  body('parentEmail').optional({ checkFalsy: true }).trim().isEmail().withMessage('Invalid parent email.').normalizeEmail(),
  body('address').optional({ checkFalsy: true }).trim().isLength({ max: 500 }),
  body('bloodGroup')
    .optional({ checkFalsy: true })
    .isIn(BLOOD_GROUPS)
    .withMessage('Invalid blood group.'),
  body('class').optional({ checkFalsy: true }).isMongoId().withMessage('Invalid class selected.'),
  body('identificationMark').optional({ checkFalsy: true }).trim().isLength({ max: 250 }),
  body('DOB').optional({ checkFalsy: true }).isISO8601().withMessage('Invalid date of birth.'),
];

const facultyValidation = [
  body('name').trim().notEmpty().withMessage('Faculty name is required.').isLength({ max: 120 }),
  body('email').trim().isEmail().withMessage('Valid email is required.').normalizeEmail(),
  body('phone').optional({ checkFalsy: true }).trim().isLength({ max: 20 }),
  body('role').optional({ checkFalsy: true }).trim().isLength({ max: 80 }),
  body('wing').optional({ checkFalsy: true }).isIn(WING_CODES).withMessage('Wing must be HS, HSS, or VHSE.'),
  body('address').optional({ checkFalsy: true }).trim().isLength({ max: 500 }),
  body('bloodGroup')
    .optional({ checkFalsy: true })
    .isIn(BLOOD_GROUPS)
    .withMessage('Invalid blood group.'),
  body('classTeacherOf').optional({ checkFalsy: true }).isMongoId().withMessage('Invalid class selected.'),
];

const classValidation = [
  body('wing').optional({ checkFalsy: true }).isIn(WING_CODES).withMessage('Wing must be HS, HSS, or VHSE.'),
  body('standard').trim().notEmpty().withMessage('Standard is required.').isLength({ max: 20 }),
  body('division').trim().notEmpty().withMessage('Division is required.').isLength({ max: 20 }),
  body('academicYear')
    .trim()
    .notEmpty()
    .withMessage('Academic year is required.')
    .matches(/^\d{4}-\d{2,4}$/)
    .withMessage('Academic year should look like 2026-27.'),
  body('classTeacher').optional({ checkFalsy: true }).isMongoId().withMessage('Invalid faculty selected.'),
];

const eventValidation = [
  body('title').trim().notEmpty().withMessage('Event title is required.').isLength({ max: 160 }),
  body('description').trim().notEmpty().withMessage('Description is required.').isLength({ max: 4000 }),
  body('dateTime').notEmpty().withMessage('Date and time are required.').isISO8601().withMessage('Invalid date/time.'),
  body('venue').trim().notEmpty().withMessage('Venue is required.').isLength({ max: 200 }),
  body('otherDetails').optional({ checkFalsy: true }).trim().isLength({ max: 2000 }),
];

const slideValidation = [
  body('title').trim().notEmpty().withMessage('Slide title is required.').isLength({ max: 120 }),
  body('caption').optional({ checkFalsy: true }).trim().isLength({ max: 300 }),
  body('type').optional({ checkFalsy: true }).isIn(SLIDE_TYPES).withMessage('Invalid slide type.'),
  body('order').optional({ checkFalsy: true }).isInt({ min: 0, max: 999 }).withMessage('Order must be a positive integer.'),
];

const timetableEntryValidation = [
  body('day').isIn(DAYS).withMessage('Invalid day selected.'),
  body('period').isInt({ min: 1, max: 8 }).withMessage('Period must be between 1 and 8.'),
  body('startTime').trim().notEmpty().withMessage('Start time is required.'),
  body('endTime').trim().notEmpty().withMessage('End time is required.'),
  body('class').isMongoId().withMessage('Please select a valid class.'),
  body('subject').trim().notEmpty().withMessage('Subject is required.').isLength({ max: 100 }),
];

const studentChangeRequestValidation = [
  body('field')
    .isIn(Object.keys(STUDENT_EDITABLE_FIELDS))
    .withMessage('Invalid field selected for change request.'),
  body('requestedValue').trim().notEmpty().withMessage('Requested new value is required.').isLength({ max: 500 }),
  body('reason').trim().notEmpty().withMessage('Please provide a reason for the change.').isLength({ max: 500 }),
];

const facultyChangeRequestValidation = [
  body('field')
    .isIn(Object.keys(FACULTY_EDITABLE_FIELDS))
    .withMessage('Invalid field selected for change request.'),
  body('requestedValue').trim().notEmpty().withMessage('Requested new value is required.').isLength({ max: 500 }),
  body('reason').trim().notEmpty().withMessage('Please provide a reason for the change.').isLength({ max: 500 }),
];

const requestReviewValidation = [
  body('action').isIn(['approve', 'reject']).withMessage('Action must be approve or reject.'),
  body('adminRemark').optional({ checkFalsy: true }).trim().isLength({ max: 500 }),
];

module.exports = {
  loginValidation,
  forgotPasswordValidation,
  resetPasswordValidation,
  studentValidation,
  facultyValidation,
  classValidation,
  eventValidation,
  slideValidation,
  timetableEntryValidation,
  studentChangeRequestValidation,
  facultyChangeRequestValidation,
  requestReviewValidation,
};
