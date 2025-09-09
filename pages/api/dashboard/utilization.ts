import { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '../../../lib/mongodb';
import Faculty from '../../../models/Faculty';
import Room from '../../../models/Room';
import Timetable from '../../../models/Timetable';
import { ApiResponse } from '../../../lib/types';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ApiResponse>
) {
  if (req.method !== 'GET') {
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

    const { timetableId } = req.query;

    let timetables;
    if (timetableId) {
      timetables = await Timetable.find({ _id: timetableId });
    } else {
      timetables = await Timetable.find({ status: 'published' });
    }

    if (timetables.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No published timetables found',
      });
    }

    // Calculate faculty utilization
    const facultyUtilization = await Faculty.aggregate([
      { $match: { isActive: true } },
      {
        $lookup: {
          from: 'timetables',
          let: { facultyId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $in: ['$$facultyId', '$slots.facultyId'],
                },
              },
            },
            {
              $unwind: '$slots',
            },
            {
              $match: {
                $expr: {
                  $eq: ['$slots.facultyId', '$$facultyId'],
                },
              },
            },
          ],
          as: 'facultySlots',
        },
      },
      {
        $project: {
          facultyId: 1,
          firstName: 1,
          lastName: 1,
          department: 1,
          maxHoursPerWeek: 1,
          totalSlots: { $size: '$facultySlots' },
          totalHours: { $multiply: [{ $size: '$facultySlots' }, 2] }, // Assuming 2-hour slots
          utilizationPercentage: {
            $multiply: [
              { $divide: [{ $multiply: [{ $size: '$facultySlots' }, 2] }, '$maxHoursPerWeek'] },
              100,
            ],
          },
        },
      },
      { $sort: { utilizationPercentage: -1 } },
    ]);

    // Calculate room utilization
    const roomUtilization = await Room.aggregate([
      { $match: { isActive: true } },
      {
        $lookup: {
          from: 'timetables',
          let: { roomId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $in: ['$$roomId', '$slots.roomId'],
                },
              },
            },
            {
              $unwind: '$slots',
            },
            {
              $match: {
                $expr: {
                  $eq: ['$slots.roomId', '$$roomId'],
                },
              },
            },
          ],
          as: 'roomSlots',
        },
      },
      {
        $project: {
          roomNumber: 1,
          roomName: 1,
          building: 1,
          capacity: 1,
          type: 1,
          totalSlots: { $size: '$roomSlots' },
          totalHours: { $multiply: [{ $size: '$roomSlots' }, 2] }, // Assuming 2-hour slots
          utilizationPercentage: {
            $multiply: [
              { $divide: [{ $multiply: [{ $size: '$roomSlots' }, 2] }, 40] }, // Assuming 40 hours per week
              100,
            ],
          },
        },
      },
      { $sort: { utilizationPercentage: -1 } },
    ]);

    // Calculate overall statistics
    const totalFaculty = facultyUtilization.length;
    const totalRooms = roomUtilization.length;
    const avgFacultyUtilization = facultyUtilization.reduce((sum, f) => sum + f.utilizationPercentage, 0) / totalFaculty;
    const avgRoomUtilization = roomUtilization.reduce((sum, r) => sum + r.utilizationPercentage, 0) / totalRooms;

    const underutilizedFaculty = facultyUtilization.filter(f => f.utilizationPercentage < 50);
    const overutilizedFaculty = facultyUtilization.filter(f => f.utilizationPercentage > 90);
    const underutilizedRooms = roomUtilization.filter(r => r.utilizationPercentage < 30);
    const overutilizedRooms = roomUtilization.filter(r => r.utilizationPercentage > 80);

    res.status(200).json({
      success: true,
      message: 'Utilization report generated successfully',
      data: {
        facultyUtilization,
        roomUtilization,
        summary: {
          totalFaculty,
          totalRooms,
          avgFacultyUtilization: Math.round(avgFacultyUtilization * 100) / 100,
          avgRoomUtilization: Math.round(avgRoomUtilization * 100) / 100,
          underutilizedFaculty: underutilizedFaculty.length,
          overutilizedFaculty: overutilizedFaculty.length,
          underutilizedRooms: underutilizedRooms.length,
          overutilizedRooms: overutilizedRooms.length,
        },
        recommendations: [
          ...(underutilizedFaculty.length > 0 ? [`${underutilizedFaculty.length} faculty members are underutilized (< 50%)`] : []),
          ...(overutilizedFaculty.length > 0 ? [`${overutilizedFaculty.length} faculty members are overutilized (> 90%)`] : []),
          ...(underutilizedRooms.length > 0 ? [`${underutilizedRooms.length} rooms are underutilized (< 30%)`] : []),
          ...(overutilizedRooms.length > 0 ? [`${overutilizedRooms.length} rooms are overutilized (> 80%)`] : []),
        ],
      },
    });
  } catch (error: any) {
    console.error('Utilization report error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
}

