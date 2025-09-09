import { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '../../../lib/mongodb';
import Timetable from '../../../models/Timetable';
import Course from '../../../models/Course';
import Faculty from '../../../models/Faculty';
import Room from '../../../models/Room';
import Timeslot from '../../../models/Timeslot';
import { timetableGenerationSchema } from '../../../lib/validation';
import { ApiResponse } from '../../../lib/types';

// Simple timetable generation algorithm
function generateTimetable(
  courses: any[],
  faculty: any[],
  rooms: any[],
  timeslots: any[],
  semester: number,
  year: number
) {
  const slots: any[] = [];
  const conflicts: any[] = [];
  const facultySchedule: { [key: string]: any[] } = {};
  const roomSchedule: { [key: string]: any[] } = {};

  // Initialize schedules
  faculty.forEach(f => {
    facultySchedule[f._id] = [];
  });
  rooms.forEach(r => {
    roomSchedule[r._id] = [];
  });

  // Sort courses by priority (core courses first, then by credits)
  const sortedCourses = courses.sort((a, b) => {
    if (a.type === 'core' && b.type !== 'core') return -1;
    if (a.type !== 'core' && b.type === 'core') return 1;
    return b.credits - a.credits;
  });

  for (const course of sortedCourses) {
    // Find available faculty for this course
    const availableFaculty = faculty.filter(f => 
      f.subjects.includes(course.courseCode) && 
      f.isActive &&
      facultySchedule[f._id].length < f.maxHoursPerWeek
    );

    if (availableFaculty.length === 0) {
      conflicts.push({
        type: 'no_faculty',
        course: course.courseCode,
        message: `No available faculty for course ${course.courseName}`,
      });
      continue;
    }

    // Find suitable rooms for this course
    const suitableRooms = rooms.filter(r => 
      r.capacity >= course.maxStudents && 
      r.type === (course.type === 'lab' ? 'lab' : 'lecture') &&
      r.isActive
    );

    if (suitableRooms.length === 0) {
      conflicts.push({
        type: 'no_room',
        course: course.courseCode,
        message: `No suitable room for course ${course.courseName}`,
      });
      continue;
    }

    // Try to schedule the course
    let scheduled = false;
    const requiredSlots = Math.ceil(course.hoursPerWeek / 2); // Assuming 2-hour slots

    for (let i = 0; i < requiredSlots && !scheduled; i++) {
      for (const facultyMember of availableFaculty) {
        for (const room of suitableRooms) {
          for (const timeslot of timeslots) {
            // Check if faculty is available at this time
            const facultyAvailable = facultyMember.availability.some((av: any) => 
              av.day === timeslot.day &&
              av.startTime <= timeslot.startTime &&
              av.endTime >= timeslot.endTime
            );

            if (!facultyAvailable) continue;

            // Check for conflicts
            const facultyConflict = facultySchedule[facultyMember._id].some((s: any) =>
              s.day === timeslot.day &&
              s.startTime === timeslot.startTime
            );

            const roomConflict = roomSchedule[room._id].some((s: any) =>
              s.day === timeslot.day &&
              s.startTime === timeslot.startTime
            );

            if (facultyConflict || roomConflict) continue;

            // Schedule the slot
            const slot = {
              courseId: course._id,
              facultyId: facultyMember._id,
              roomId: room._id,
              timeslotId: timeslot._id,
              day: timeslot.day,
              startTime: timeslot.startTime,
              endTime: timeslot.endTime,
              semester,
              year,
              studentGroups: [`${course.courseCode}_${semester}_${year}`],
            };

            slots.push(slot);
            facultySchedule[facultyMember._id].push(slot);
            roomSchedule[room._id].push(slot);
            scheduled = true;
            break;
          }
          if (scheduled) break;
        }
        if (scheduled) break;
      }
    }

    if (!scheduled) {
      conflicts.push({
        type: 'scheduling_conflict',
        course: course.courseCode,
        message: `Could not schedule course ${course.courseName}`,
      });
    }
  }

  return { slots, conflicts };
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ApiResponse>
) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed',
    });
  }

  try {
    await dbConnect();

    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access token required',
      });
    }

    const { verifyToken } = await import('../../../lib/jwt');
    const decoded = verifyToken(token);

    if (decoded.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions',
      });
    }

    const { error, value } = timetableGenerationSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const { semester, year, courses, faculty, rooms, timeslots } = value;

    // Fetch data from database
    const [courseData, facultyData, roomData, timeslotData] = await Promise.all([
      Course.find({ _id: { $in: courses }, isActive: true }),
      Faculty.find({ _id: { $in: faculty }, isActive: true }),
      Room.find({ _id: { $in: rooms }, isActive: true }),
      Timeslot.find({ _id: { $in: timeslots }, isActive: true }),
    ]);

    if (courseData.length === 0 || facultyData.length === 0 || roomData.length === 0 || timeslotData.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid data provided. Please ensure all IDs exist and are active.',
      });
    }

    // Generate timetable
    const { slots, conflicts } = generateTimetable(
      courseData,
      facultyData,
      roomData,
      timeslotData,
      semester,
      year
    );

    // Calculate analytics
    const analytics = {
      facultyUtilization: facultyData.map(f => {
        const facultySlots = slots.filter(s => s.facultyId === f._id);
        const totalHours = facultySlots.length * 2; // Assuming 2-hour slots
        return {
          facultyId: f._id,
          totalHours,
          utilizationPercentage: (totalHours / f.maxHoursPerWeek) * 100,
        };
      }),
      roomUtilization: roomData.map(r => {
        const roomSlots = slots.filter(s => s.roomId === r._id);
        const totalHours = roomSlots.length * 2;
        return {
          roomId: r._id,
          totalHours,
          utilizationPercentage: (totalHours / 40) * 100, // Assuming 40 hours per week
        };
      }),
      studentLoad: [], // This would need student data to calculate
    };

    // Create timetable
    const timetable = new Timetable({
      name: `Timetable ${semester}-${year}`,
      semester,
      year,
      slots,
      status: 'draft',
      createdBy: decoded.userId,
      conflicts,
      analytics,
    });

    await timetable.save();

    res.status(201).json({
      success: true,
      message: 'Timetable generated successfully',
      data: {
        timetable: {
          id: timetable._id,
          name: timetable.name,
          semester: timetable.semester,
          year: timetable.year,
          slotsCount: slots.length,
          conflictsCount: conflicts.length,
          status: timetable.status,
          generatedAt: timetable.generatedAt,
        },
        conflicts,
        analytics,
      },
    });
  } catch (error: any) {
    console.error('Timetable generation error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
}

