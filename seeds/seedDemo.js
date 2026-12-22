require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Faculty = require('../models/Faculty');
const Student = require('../models/Student');
const ClassRoom = require('../models/ClassRoom');
const Timetable = require('../models/Timetable');
const Attendance = require('../models/Attendance');
const ChangeRequest = require('../models/ChangeRequest');
const Event = require('../models/Event');
const { hashPassword } = require('../services/password.service');
const { normalizeDateUTC } = require('../utils/helpers');
const { ROLES } = require('../utils/constants');

async function seedDemo() {
  try {
    await connectDB();

    const demoPassword = 'Password@123';
    const passwordHash = await hashPassword(demoPassword);

    // 1. Classrooms
    let class10A = await ClassRoom.findOne({ standard: '10', division: 'A', academicYear: '2026-27' });
    if (!class10A) {
      class10A = await ClassRoom.create({ wing: 'HS', standard: '10', division: 'A', academicYear: '2026-27' });
    }
    let classPlus1 = await ClassRoom.findOne({ standard: '+1', division: 'CS', academicYear: '2026-27' });
    if (!classPlus1) {
      classPlus1 = await ClassRoom.create({ wing: 'VHSE', standard: '+1', division: 'CS', academicYear: '2026-27' });
    }

    // 2. Faculty
    let teacher = await Faculty.findOne({ email: 'anitha.nair@gvhsskoyilandy.edu.in' });
    if (!teacher) {
      teacher = await Faculty.create({
        name: 'Anitha Nair',
        email: 'anitha.nair@gvhsskoyilandy.edu.in',
        phone: '9847001122',
        role: 'HST Mathematics',
        wing: 'HS',
        bloodGroup: 'O+',
        subjects: ['Mathematics', 'Statistics'],
        qualifications: ['M.Sc Mathematics', 'B.Ed', 'SET'],
        address: 'Koyilandy, Kozhikode',
        classTeacherOf: class10A._id,
      });
      class10A.classTeacher = teacher._id;
      await class10A.save();

      await User.findOneAndUpdate(
        { email: teacher.email },
        { email: teacher.email, passwordHash, role: ROLES.FACULTY, refId: teacher._id, refModel: 'Faculty', isActive: true },
        { upsert: true }
      );
    }

    // 3. Students
    const demoStudents = [
      { admissionNo: 'GV2026-101', name: 'Arjun Menon', email: 'arjun.menon@student.gvhss.edu.in', phone: '9847010001', parentName: 'Rajesh Menon', parentPhone: '9847010002', bloodGroup: 'A+', DOB: new Date('2011-05-14') },
      { admissionNo: 'GV2026-102', name: 'Meera Krishnan', email: 'meera.k@student.gvhss.edu.in', phone: '9847010003', parentName: 'Krishnan P', parentPhone: '9847010004', bloodGroup: 'B+', DOB: new Date('2011-08-22') },
      { admissionNo: 'GV2026-103', name: 'Fathima Shah', email: 'fathima.s@student.gvhss.edu.in', phone: '9847010005', parentName: 'Shahul Hameed', parentPhone: '9847010006', bloodGroup: 'O+', DOB: new Date('2011-03-09') },
    ];

    const createdStudents = [];
    for (const s of demoStudents) {
      let student = await Student.findOne({ admissionNo: s.admissionNo });
      if (!student) {
        student = await Student.create({ ...s, class: class10A._id, address: 'Koyilandy, Kozhikode' });
      }
      await User.findOneAndUpdate(
        { email: student.email },
        { email: student.email, passwordHash, role: ROLES.STUDENT, refId: student._id, refModel: 'Student', isActive: true },
        { upsert: true }
      );
      createdStudents.push(student);
    }

    // 4. Timetable entries for faculty
    const slots = [
      { day: 'Monday', period: 1, startTime: '09:30', endTime: '10:15', class: class10A._id, subject: 'Mathematics' },
      { day: 'Monday', period: 3, startTime: '11:15', endTime: '12:00', class: classPlus1._id, subject: 'Statistics' },
      { day: 'Tuesday', period: 2, startTime: '10:15', endTime: '11:00', class: class10A._id, subject: 'Mathematics' },
      { day: 'Wednesday', period: 1, startTime: '09:30', endTime: '10:15', class: class10A._id, subject: 'Mathematics' },
      { day: 'Thursday', period: 4, startTime: '12:00', endTime: '12:45', class: classPlus1._id, subject: 'Statistics' },
    ];
    for (const slot of slots) {
      await Timetable.findOneAndUpdate(
        { faculty: teacher._id, day: slot.day, period: slot.period },
        { faculty: teacher._id, ...slot },
        { upsert: true }
      );
    }

    // 5. Attendance record for today
    const today = normalizeDateUTC();
    await Attendance.findOneAndUpdate(
      { class: class10A._id, date: today },
      {
        class: class10A._id,
        date: today,
        markedBy: teacher._id,
        records: createdStudents.map((st, idx) => ({
          student: st._id,
          status: idx === 2 ? 'late' : 'present',
        })),
      },
      { upsert: true }
    );

    // 6. Sample change request
    const firstUser = await User.findOne({ email: createdStudents[0].email });
    const existingReq = await ChangeRequest.findOne({ requesterUser: firstUser._id, field: 'phone' });
    if (!existingReq && firstUser) {
      await ChangeRequest.create({
        requesterType: 'Student',
        requesterId: createdStudents[0]._id,
        requesterUser: firstUser._id,
        field: 'phone',
        currentValue: createdStudents[0].phone,
        requestedValue: '9847099988',
        reason: 'Updated family mobile number.',
      });
    }

    // 7. Sample published events
    const demoEvents = [
      {
        title: 'Annual Science & Vocational Expo 2026',
        description: 'Students across High School and VHSE streams showcase innovative science models, robotics demos, and vocational projects.',
        dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        venue: 'Main Auditorium, GVHSS Koyilandy',
        otherDetails: 'Open to parents and visitors from 9:30 AM to 4:00 PM.',
        isPublished: true,
      },
      {
        title: 'Annual Sports Meet',
        description: 'Inter-house athletics, track events, and relay championships featuring students from all divisions.',
        dateTime: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000),
        venue: 'School Ground',
        otherDetails: 'Participants must report by 8:30 AM in house uniform.',
        isPublished: true,
      },
    ];
    for (const ev of demoEvents) {
      const exists = await Event.findOne({ title: ev.title });
      if (!exists) await Event.create(ev);
    }

    console.log('[SeedDemo] Demo data seeded successfully!');
    console.log('[SeedDemo] Faculty login: anitha.nair@gvhsskoyilandy.edu.in / Password@123');
    console.log('[SeedDemo] Student login: arjun.menon@student.gvhss.edu.in / Password@123');
  } catch (err) {
    console.error('[SeedDemo] Error:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedDemo();
