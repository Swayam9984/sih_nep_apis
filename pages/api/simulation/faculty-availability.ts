import { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '../../../lib/mongodb';
import Faculty from '../../../models/Faculty';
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

    const { facultyId, newAvailability, timetableId } = req.body;

    if (!facultyId || !newAvailability || !timetableId) {
      return res.status(400).json({
        success: false,
        message: 'Faculty ID, new availability, and timetable ID are required',
      });
    }

    // Update faculty availability
    const faculty = await Faculty.findByIdAndUpdate(
      facultyId,
      { availability: newAvailability },
      { new: true, runValidators: true }
    );

    if (!faculty) {
      return res.status(404).json({
        success: false,
        message: 'Faculty not found',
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

    // Simulate impact on timetable
    const affectedSlots = timetable.slots.filter((slot: any) => 
      slot.facultyId === facultyId
    );

    const conflicts: any[] = [];
    
    // Check for conflicts with new availability
    affectedSlots.forEach((slot: any) => {
      const isAvailable = newAvailability.some((av: any) => 
        av.day === slot.day &&
        av.startTime <= slot.startTime &&
        av.endTime >= slot.endTime
      );

      if (!isAvailable) {
        conflicts.push({
          type: 'faculty_unavailable',
          slotId: slot._id,
          facultyId,
          day: slot.day,
          startTime: slot.startTime,
          endTime: slot.endTime,
          message: `Faculty ${faculty.firstName} ${faculty.lastName} is no longer available for this slot`,
        });
      }
    });

    res.status(200).json({
      success: true,
      message: 'Faculty availability updated successfully',
      data: {
        faculty: {
          id: faculty._id,
          firstName: faculty.firstName,
          lastName: faculty.lastName,
          availability: faculty.availability,
        },
        affectedSlots: affectedSlots.length,
        conflicts,
        recommendation: conflicts.length > 0 
          ? 'Consider regenerating the timetable to resolve conflicts'
          : 'No conflicts detected with the new availability',
      },
    });
  } catch (error: any) {
    console.error('Faculty availability simulation error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
}

