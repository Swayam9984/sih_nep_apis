import { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '../../../lib/mongodb';
import Course from '../../../models/Course';
import Faculty from '../../../models/Faculty';
import Room from '../../../models/Room';
import Timeslot from '../../../models/Timeslot';
import Timetable from '../../../models/Timetable';
import { ApiResponse } from '../../../lib/types';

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

    const { courseId, timetableId } = req.body;

    if (!courseId || !timetableId) {
      return res.status(400).json({
        success: false,
        message: 'Course ID and timetable ID are required',
      });
    }

    // Get the course
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found',
      });
    }

    // Get the timetable
    const timetable = await Timetable.findById(timetableId);
    if (!timetable) {
      return res.status(404).json({
        success: false,
        message: 'Timetable not found',
      });
    }

    // Find available faculty for this course
    const availableFaculty = await Faculty.find({
      subjects: course.courseCode,
      isActive: true,
    });

    if (availableFaculty.length === 0) {
      return res.status(400).json({
        success: false,
        message: `No faculty available for course ${course.courseName}`,
      });
    }

    // Find suitable rooms
    const suitableRooms = await Room.find({
      capacity: { $gte: course.maxStudents },
      type: course.type === 'lab' ? 'lab' : 'lecture',
      isActive: true,
    });

    if (suitableRooms.length === 0) {
      return res.status(400).json({
        success: false,
        message: `No suitable rooms available for course ${course.courseName}`,
      });
    }

    // Get available timeslots
    const timeslots = await Timeslot.find({ isActive: true });

    // Simulate scheduling the new course
    const simulationResults = {
      course: {
        id: course._id,
        courseCode: course.courseCode,
        courseName: course.courseName,
        credits: course.credits,
        hoursPerWeek: course.hoursPerWeek,
        type: course.type,
      },
      availableFaculty: availableFaculty.map(f => ({
        id: f._id,
        name: `${f.firstName} ${f.lastName}`,
        department: f.department,
        currentLoad: timetable.slots.filter((s: any) => s.facultyId === f._id).length,
        maxHours: f.maxHoursPerWeek,
      })),
      suitableRooms: suitableRooms.map(r => ({
        id: r._id,
        roomNumber: r.roomNumber,
        roomName: r.roomName,
        capacity: r.capacity,
        type: r.type,
        currentUtilization: timetable.slots.filter((s: any) => s.roomId === r._id).length,
      })),
      possibleSlots: [] as Array<{
        day: string;
        startTime: string;
        endTime: string;
        faculty: string;
        room: string;
      }>,
      conflicts: [] as Array<{
        type: string;
        message: string;
      }>,
    };

    // Find possible time slots for the new course
    const requiredSlots = Math.ceil(course.hoursPerWeek / 2); // Assuming 2-hour slots
    let possibleSlots = 0;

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

          // Check for conflicts with existing timetable
          const facultyConflict = timetable.slots.some((s: any) =>
            s.facultyId === facultyMember._id &&
            s.day === timeslot.day &&
            s.startTime === timeslot.startTime
          );

          const roomConflict = timetable.slots.some((s: any) =>
            s.roomId === room._id &&
            s.day === timeslot.day &&
            s.startTime === timeslot.startTime
          );

          if (!facultyConflict && !roomConflict) {
            simulationResults.possibleSlots.push({
              day: timeslot.day,
              startTime: timeslot.startTime,
              endTime: timeslot.endTime,
              faculty: `${facultyMember.firstName} ${facultyMember.lastName}`,
              room: `${room.roomNumber} (${room.roomName})`,
            });
            possibleSlots++;
          }
        }
      }
    }

    // Check if we can schedule the required slots
    if (possibleSlots < requiredSlots) {
      simulationResults.conflicts.push({
        type: 'insufficient_slots',
        message: `Only ${possibleSlots} slots available, but ${requiredSlots} required for ${course.courseName}`,
      });
    }

    res.status(200).json({
      success: true,
      message: 'Course addition simulation completed',
      data: simulationResults,
    });
  } catch (error: any) {
    console.error('Add course simulation error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
}
