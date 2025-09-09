import { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '../../../../lib/mongodb';
import Timetable from '../../../../models/Timetable';
import Course from '../../../../models/Course';
import Faculty from '../../../../models/Faculty';
import Room from '../../../../models/Room';
import Timeslot from '../../../../models/Timeslot';
import { ApiResponse } from '../../../../lib/types';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ApiResponse>
) {
  if (req.method !== 'PUT') {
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

    const { verifyToken } = await import('../../../../lib/jwt');
    const decoded = verifyToken(token);

    if (decoded.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions',
      });
    }

    const { id } = req.query;
    const { slotId, updates } = req.body;

    if (!slotId || !updates) {
      return res.status(400).json({
        success: false,
        message: 'Slot ID and updates are required',
      });
    }

    const timetable = await Timetable.findById(id);
    if (!timetable) {
      return res.status(404).json({
        success: false,
        message: 'Timetable not found',
      });
    }

    // Find the slot to edit
    const slotIndex = timetable.slots.findIndex((slot: any) => slot._id.toString() === slotId);
    if (slotIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Slot not found',
      });
    }

    const originalSlot = timetable.slots[slotIndex];
    const updatedSlot = { ...originalSlot.toObject(), ...updates };

    // Validate the updated slot
    const [course, faculty, room, timeslot] = await Promise.all([
      Course.findById(updatedSlot.courseId),
      Faculty.findById(updatedSlot.facultyId),
      Room.findById(updatedSlot.roomId),
      Timeslot.findById(updatedSlot.timeslotId),
    ]);

    if (!course || !faculty || !room || !timeslot) {
      return res.status(400).json({
        success: false,
        message: 'Invalid course, faculty, room, or timeslot ID',
      });
    }

    // Check for conflicts
    const conflicts: any[] = [];

    // Check faculty availability
    const facultyAvailable = faculty.availability.some((av: any) => 
      av.day === updatedSlot.day &&
      av.startTime <= updatedSlot.startTime &&
      av.endTime >= updatedSlot.endTime
    );

    if (!facultyAvailable) {
      conflicts.push({
        type: 'faculty_unavailable',
        message: `Faculty ${faculty.firstName} ${faculty.lastName} is not available at this time`,
        slotId,
      });
    }

    // Check for faculty conflicts
    const facultyConflict = timetable.slots.some((slot: any, index: number) => 
      index !== slotIndex &&
      slot.facultyId === updatedSlot.facultyId &&
      slot.day === updatedSlot.day &&
      slot.startTime === updatedSlot.startTime
    );

    if (facultyConflict) {
      conflicts.push({
        type: 'faculty_double_booking',
        message: `Faculty is already scheduled at this time`,
        slotId,
      });
    }

    // Check for room conflicts
    const roomConflict = timetable.slots.some((slot: any, index: number) => 
      index !== slotIndex &&
      slot.roomId === updatedSlot.roomId &&
      slot.day === updatedSlot.day &&
      slot.startTime === updatedSlot.startTime
    );

    if (roomConflict) {
      conflicts.push({
        type: 'room_double_booking',
        message: `Room is already booked at this time`,
        slotId,
      });
    }

    // Check room capacity
    if (room.capacity < course.maxStudents) {
      conflicts.push({
        type: 'room_capacity_exceeded',
        message: `Room capacity (${room.capacity}) is less than course max students (${course.maxStudents})`,
        slotId,
      });
    }

    // Check faculty expertise
    if (!faculty.subjects.includes(course.courseCode)) {
      conflicts.push({
        type: 'faculty_expertise_mismatch',
        message: `Faculty does not teach this course`,
        slotId,
      });
    }

    // Update the slot
    timetable.slots[slotIndex] = updatedSlot;

    // Update conflicts
    timetable.conflicts = [...timetable.conflicts, ...conflicts];

    // Update analytics
    const facultyUtilization = timetable.slots.reduce((acc: any, slot: any) => {
      if (!acc[slot.facultyId]) {
        acc[slot.facultyId] = 0;
      }
      acc[slot.facultyId]++;
      return acc;
    }, {});

    timetable.analytics.facultyUtilization = Object.entries(facultyUtilization).map(([facultyId, totalHours]: [string, any]) => ({
      facultyId,
      totalHours: totalHours * 2, // Assuming 2-hour slots
      utilizationPercentage: 0, // Will be calculated based on faculty max hours
    }));

    await timetable.save();

    res.status(200).json({
      success: true,
      message: 'Timetable slot updated successfully',
      data: {
        updatedSlot,
        conflicts,
        hasConflicts: conflicts.length > 0,
        recommendation: conflicts.length > 0 
          ? 'Please resolve conflicts before publishing the timetable'
          : 'Slot updated successfully with no conflicts',
      },
    });
  } catch (error: any) {
    console.error('Timetable edit error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
}

