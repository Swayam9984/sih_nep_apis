import { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '../../../lib/mongodb';
import Timetable from '../../../models/Timetable';
import Course from '../../../models/Course';
import Faculty from '../../../models/Faculty';
import Room from '../../../models/Room';
import Timeslot from '../../../models/Timeslot';
import { ApiResponse } from '../../../lib/types';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ApiResponse>
) {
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

    const { id } = req.query;

    if (req.method === 'GET') {
      // Get timetable by ID with populated data
      const timetable = await Timetable.findById(id)
        .populate('createdBy', 'firstName lastName email');

      if (!timetable) {
        return res.status(404).json({
          success: false,
          message: 'Timetable not found',
        });
      }

      // Populate slot details
      const populatedSlots = await Promise.all(
        timetable.slots.map(async (slot: any) => {
          const [course, faculty, room, timeslot] = await Promise.all([
            Course.findById(slot.courseId).select('courseCode courseName department credits type'),
            Faculty.findById(slot.facultyId).select('firstName lastName facultyId department'),
            Room.findById(slot.roomId).select('roomNumber roomName building floor capacity type'),
            Timeslot.findById(slot.timeslotId).select('day startTime endTime duration'),
          ]);

          return {
            ...slot.toObject(),
            course,
            faculty,
            room,
            timeslot,
          };
        })
      );

      res.status(200).json({
        success: true,
        message: 'Timetable retrieved successfully',
        data: {
          timetable: {
            ...timetable.toObject(),
            slots: populatedSlots,
          },
        },
      });
    } else if (req.method === 'DELETE') {
      // Delete timetable
      if (decoded.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Insufficient permissions',
        });
      }

      const timetable = await Timetable.findByIdAndDelete(id);
      if (!timetable) {
        return res.status(404).json({
          success: false,
          message: 'Timetable not found',
        });
      }

      res.status(200).json({
        success: true,
        message: 'Timetable deleted successfully',
      });
    } else {
      res.status(405).json({
        success: false,
        message: 'Method not allowed',
      });
    }
  } catch (error: any) {
    console.error('Timetable API error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
}

