import Joi from 'joi';

export const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  role: Joi.string().valid('admin', 'faculty', 'student').required(),
  firstName: Joi.string().required(),
  lastName: Joi.string().required(),
  phone: Joi.string().optional(),
});

export const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

export const studentSchema = Joi.object({
  studentId: Joi.string().required(),
  firstName: Joi.string().required(),
  lastName: Joi.string().required(),
  email: Joi.string().email().required(),
  phone: Joi.string().optional(),
  course: Joi.string().required(),
  semester: Joi.number().min(1).max(8).required(),
  year: Joi.number().min(1).max(4).required(),
  subjects: Joi.array().items(Joi.string()).default([]),
});

export const facultySchema = Joi.object({
  facultyId: Joi.string().required(),
  firstName: Joi.string().required(),
  lastName: Joi.string().required(),
  email: Joi.string().email().required(),
  phone: Joi.string().optional(),
  department: Joi.string().required(),
  designation: Joi.string().required(),
  subjects: Joi.array().items(Joi.string()).default([]),
  availability: Joi.array().items(Joi.object({
    day: Joi.string().valid('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday').required(),
    startTime: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required(),
    endTime: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required(),
  })).default([]),
  maxHoursPerWeek: Joi.number().min(1).max(40).required(),
});

export const courseSchema = Joi.object({
  courseCode: Joi.string().required(),
  courseName: Joi.string().required(),
  department: Joi.string().required(),
  credits: Joi.number().min(1).max(6).required(),
  semester: Joi.number().min(1).max(8).required(),
  year: Joi.number().min(1).max(4).required(),
  type: Joi.string().valid('core', 'elective', 'lab', 'project').required(),
  prerequisites: Joi.array().items(Joi.string()).default([]),
  maxStudents: Joi.number().min(1).required(),
  hoursPerWeek: Joi.number().min(1).max(10).required(),
});

export const roomSchema = Joi.object({
  roomNumber: Joi.string().required(),
  roomName: Joi.string().required(),
  building: Joi.string().required(),
  floor: Joi.number().min(0).required(),
  capacity: Joi.number().min(1).required(),
  type: Joi.string().valid('lecture', 'lab', 'seminar', 'conference').required(),
  equipment: Joi.array().items(Joi.string()).default([]),
});

export const timeslotSchema = Joi.object({
  day: Joi.string().valid('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday').required(),
  startTime: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required(),
  endTime: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required(),
  // duration is not included in validation - will be calculated automatically
});

export const timetableGenerationSchema = Joi.object({
  semester: Joi.number().min(1).max(8).required(),
  year: Joi.number().min(1).max(4).required(),
  courses: Joi.array().items(Joi.string()).required(),
  faculty: Joi.array().items(Joi.string()).required(),
  rooms: Joi.array().items(Joi.string()).required(),
  timeslots: Joi.array().items(Joi.string()).required(),
});
