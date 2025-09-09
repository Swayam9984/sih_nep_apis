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

    const { verifyToken } = await import('../../../../lib/jwt');
    const decoded = verifyToken(token);

    if (decoded.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions',
      });
    }

    const { id } = req.query;
    const { conflictId, resolution } = req.body;

    const timetable = await Timetable.findById(id);
    if (!timetable) {
      return res.status(404).json({
        success: false,
        message: 'Timetable not found',
      });
    }

    // Find the conflict to resolve
    const conflictIndex = timetable.conflicts.findIndex((conflict: any) => 
      conflict._id?.toString() === conflictId || conflict.slotId === conflictId
    );

    if (conflictIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Conflict not found',
      });
    }

    const conflict = timetable.conflicts[conflictIndex];
    const resolvedConflicts: any[] = [];
    const newConflicts: any[] = [];

    // Resolve different types of conflicts
    switch (conflict.type) {
      case 'faculty_double_booking':
        await resolveFacultyDoubleBooking(timetable, conflict, resolution, resolvedConflicts, newConflicts);
        break;
      
      case 'room_double_booking':
        await resolveRoomDoubleBooking(timetable, conflict, resolution, resolvedConflicts, newConflicts);
        break;
      
      case 'faculty_unavailable':
        await resolveFacultyUnavailable(timetable, conflict, resolution, resolvedConflicts, newConflicts);
        break;
      
      case 'room_capacity_exceeded':
        await resolveRoomCapacityExceeded(timetable, conflict, resolution, resolvedConflicts, newConflicts);
        break;
      
      case 'faculty_expertise_mismatch':
        await resolveFacultyExpertiseMismatch(timetable, conflict, resolution, resolvedConflicts, newConflicts);
        break;
      
      default:
        return res.status(400).json({
          success: false,
          message: 'Unknown conflict type',
        });
    }

    // Remove resolved conflict
    timetable.conflicts.splice(conflictIndex, 1);
    
    // Add new conflicts if any
    timetable.conflicts = [...timetable.conflicts, ...newConflicts];

    await timetable.save();

    res.status(200).json({
      success: true,
      message: 'Conflict resolution completed',
      data: {
        resolvedConflicts,
        newConflicts,
        remainingConflicts: timetable.conflicts.length,
        resolution: {
          type: conflict.type,
          originalMessage: conflict.message,
          resolutionApplied: resolution,
        },
      },
    });
  } catch (error: any) {
    console.error('Conflict resolution error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
}

async function resolveFacultyDoubleBooking(
  timetable: any,
  conflict: any,
  resolution: any,
  resolvedConflicts: any[],
  newConflicts: any[]
) {
  const { slotId, newFacultyId, newTimeSlot } = resolution;

  if (newFacultyId) {
    // Replace faculty
    const slotIndex = timetable.slots.findIndex((slot: any) => slot._id.toString() === slotId);
    if (slotIndex !== -1) {
      timetable.slots[slotIndex].facultyId = newFacultyId;
      resolvedConflicts.push({
        type: 'faculty_replaced',
        message: `Faculty replaced for slot ${slotId}`,
      });
    }
  } else if (newTimeSlot) {
    // Reschedule to different time
    const slotIndex = timetable.slots.findIndex((slot: any) => slot._id.toString() === slotId);
    if (slotIndex !== -1) {
      timetable.slots[slotIndex].day = newTimeSlot.day;
      timetable.slots[slotIndex].startTime = newTimeSlot.startTime;
      timetable.slots[slotIndex].endTime = newTimeSlot.endTime;
      resolvedConflicts.push({
        type: 'slot_rescheduled',
        message: `Slot ${slotId} rescheduled to ${newTimeSlot.day} ${newTimeSlot.startTime}`,
      });
    }
  }
}

async function resolveRoomDoubleBooking(
  timetable: any,
  conflict: any,
  resolution: any,
  resolvedConflicts: any[],
  newConflicts: any[]
) {
  const { slotId, newRoomId, newTimeSlot } = resolution;

  if (newRoomId) {
    // Replace room
    const slotIndex = timetable.slots.findIndex((slot: any) => slot._id.toString() === slotId);
    if (slotIndex !== -1) {
      timetable.slots[slotIndex].roomId = newRoomId;
      resolvedConflicts.push({
        type: 'room_replaced',
        message: `Room replaced for slot ${slotId}`,
      });
    }
  } else if (newTimeSlot) {
    // Reschedule to different time
    const slotIndex = timetable.slots.findIndex((slot: any) => slot._id.toString() === slotId);
    if (slotIndex !== -1) {
      timetable.slots[slotIndex].day = newTimeSlot.day;
      timetable.slots[slotIndex].startTime = newTimeSlot.startTime;
      timetable.slots[slotIndex].endTime = newTimeSlot.endTime;
      resolvedConflicts.push({
        type: 'slot_rescheduled',
        message: `Slot ${slotId} rescheduled to ${newTimeSlot.day} ${newTimeSlot.startTime}`,
      });
    }
  }
}

async function resolveFacultyUnavailable(
  timetable: any,
  conflict: any,
  resolution: any,
  resolvedConflicts: any[],
  newConflicts: any[]
) {
  const { slotId, newFacultyId, newTimeSlot } = resolution;

  if (newFacultyId) {
    // Replace with available faculty
    const slotIndex = timetable.slots.findIndex((slot: any) => slot._id.toString() === slotId);
    if (slotIndex !== -1) {
      timetable.slots[slotIndex].facultyId = newFacultyId;
      resolvedConflicts.push({
        type: 'faculty_replaced',
        message: `Faculty replaced with available faculty for slot ${slotId}`,
      });
    }
  } else if (newTimeSlot) {
    // Reschedule to available time
    const slotIndex = timetable.slots.findIndex((slot: any) => slot._id.toString() === slotId);
    if (slotIndex !== -1) {
      timetable.slots[slotIndex].day = newTimeSlot.day;
      timetable.slots[slotIndex].startTime = newTimeSlot.startTime;
      timetable.slots[slotIndex].endTime = newTimeSlot.endTime;
      resolvedConflicts.push({
        type: 'slot_rescheduled',
        message: `Slot ${slotId} rescheduled to available time`,
      });
    }
  }
}

async function resolveRoomCapacityExceeded(
  timetable: any,
  conflict: any,
  resolution: any,
  resolvedConflicts: any[],
  newConflicts: any[]
) {
  const { slotId, newRoomId, splitClass } = resolution;

  if (newRoomId) {
    // Replace with larger room
    const slotIndex = timetable.slots.findIndex((slot: any) => slot._id.toString() === slotId);
    if (slotIndex !== -1) {
      timetable.slots[slotIndex].roomId = newRoomId;
      resolvedConflicts.push({
        type: 'room_replaced',
        message: `Room replaced with larger capacity for slot ${slotId}`,
      });
    }
  } else if (splitClass) {
    // Split into multiple slots
    const slotIndex = timetable.slots.findIndex((slot: any) => slot._id.toString() === slotId);
    if (slotIndex !== -1) {
      const originalSlot = timetable.slots[slotIndex];
      const newSlot = { ...originalSlot.toObject() };
      newSlot._id = new Date().getTime().toString(); // Generate new ID
      newSlot.studentGroups = [`${originalSlot.studentGroups[0]}_B`];
      
      timetable.slots.push(newSlot);
      resolvedConflicts.push({
        type: 'class_split',
        message: `Class split into two groups for slot ${slotId}`,
      });
    }
  }
}

async function resolveFacultyExpertiseMismatch(
  timetable: any,
  conflict: any,
  resolution: any,
  resolvedConflicts: any[],
  newConflicts: any[]
) {
  const { slotId, newFacultyId } = resolution;

  if (newFacultyId) {
    // Replace with qualified faculty
    const slotIndex = timetable.slots.findIndex((slot: any) => slot._id.toString() === slotId);
    if (slotIndex !== -1) {
      timetable.slots[slotIndex].facultyId = newFacultyId;
      resolvedConflicts.push({
        type: 'faculty_replaced',
        message: `Faculty replaced with qualified faculty for slot ${slotId}`,
      });
    }
  }
}

