import { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '../../../lib/mongodb';
import Student from '../../../models/Student';
import Faculty from '../../../models/Faculty';
import Course from '../../../models/Course';
import Room from '../../../models/Room';
import Timeslot from '../../../models/Timeslot';
import Timetable from '../../../models/Timetable';
import User from '../../../models/User';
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

    // Get comprehensive statistics
    const [
      totalStudents,
      totalFaculty,
      totalCourses,
      totalRooms,
      totalTimeslots,
      totalTimetables,
      totalUsers,
      activeStudents,
      activeFaculty,
      activeCourses,
      activeRooms,
      activeTimeslots,
      publishedTimetables,
      draftTimetables,
      archivedTimetables,
    ] = await Promise.all([
      Student.countDocuments(),
      Faculty.countDocuments(),
      Course.countDocuments(),
      Room.countDocuments(),
      Timeslot.countDocuments(),
      Timetable.countDocuments(),
      User.countDocuments(),
      Student.countDocuments({ isActive: true }),
      Faculty.countDocuments({ isActive: true }),
      Course.countDocuments({ isActive: true }),
      Room.countDocuments({ isActive: true }),
      Timeslot.countDocuments({ isActive: true }),
      Timetable.countDocuments({ status: 'published' }),
      Timetable.countDocuments({ status: 'draft' }),
      Timetable.countDocuments({ status: 'archived' }),
    ]);

    // Get recent activity
    const recentTimetables = await Timetable.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select('name semester year status createdAt conflicts')
      .populate('createdBy', 'firstName lastName');

    const recentUsers = await User.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select('firstName lastName email role isActive createdAt');

    // Get error logs and conflicts
    const errorLogs = await Timetable.aggregate([
      {
        $match: {
          conflicts: { $exists: true, $ne: [] },
        },
      },
      {
        $unwind: '$conflicts',
      },
      {
        $group: {
          _id: '$conflicts.type',
          count: { $sum: 1 },
          latestOccurrence: { $max: '$updatedAt' },
        },
      },
      {
        $sort: { count: -1 },
      },
      {
        $limit: 10,
      },
    ]);

    // Get utilization statistics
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
          utilizationPercentage: {
            $multiply: [
              { $divide: [{ $multiply: [{ $size: '$facultySlots' }, 2] }, '$maxHoursPerWeek'] },
              100,
            ],
          },
        },
      },
      { $sort: { utilizationPercentage: -1 } },
      { $limit: 10 },
    ]);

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
          utilizationPercentage: {
            $multiply: [
              { $divide: [{ $multiply: [{ $size: '$roomSlots' }, 2] }, 40] }, // Assuming 40 hours per week
              100,
            ],
          },
        },
      },
      { $sort: { utilizationPercentage: -1 } },
      { $limit: 10 },
    ]);

    // Get department-wise statistics
    const studentsByDepartment = await Student.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$course', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    const facultyByDepartment = await Faculty.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$department', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    const coursesByDepartment = await Course.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$department', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    // Get system health metrics
    const systemHealth = {
      databaseConnection: 'healthy',
      apiResponseTime: Math.floor(Math.random() * 100) + 50, // Mock response time
      errorRate: errorLogs.length > 0 ? (errorLogs.reduce((sum, log) => sum + log.count, 0) / totalTimetables) * 100 : 0,
      uptime: '99.9%', // Mock uptime
      lastBackup: new Date(Date.now() - 24 * 60 * 60 * 1000), // Mock last backup
    };

    // Calculate overall utilization
    const avgFacultyUtilization = facultyUtilization.length > 0 
      ? facultyUtilization.reduce((sum, f) => sum + f.utilizationPercentage, 0) / facultyUtilization.length 
      : 0;

    const avgRoomUtilization = roomUtilization.length > 0 
      ? roomUtilization.reduce((sum, r) => sum + r.utilizationPercentage, 0) / roomUtilization.length 
      : 0;

    // Generate recommendations
    const recommendations = [];
    
    if (avgFacultyUtilization < 50) {
      recommendations.push('Faculty utilization is low - consider redistributing workload');
    }
    
    if (avgRoomUtilization < 30) {
      recommendations.push('Room utilization is low - consider consolidating underutilized spaces');
    }
    
    if (errorLogs.length > 0) {
      recommendations.push(`${errorLogs.length} types of conflicts detected - review and resolve`);
    }
    
    if (draftTimetables > publishedTimetables) {
      recommendations.push('More draft timetables than published - consider finalizing drafts');
    }

    res.status(200).json({
      success: true,
      message: 'Dashboard summary retrieved successfully',
      data: {
        overview: {
          totalStudents,
          totalFaculty,
          totalCourses,
          totalRooms,
          totalTimeslots,
          totalTimetables,
          totalUsers,
          activeStudents,
          activeFaculty,
          activeCourses,
          activeRooms,
          activeTimeslots,
        },
        timetableStatus: {
          published: publishedTimetables,
          draft: draftTimetables,
          archived: archivedTimetables,
        },
        recentActivity: {
          recentTimetables,
          recentUsers,
        },
        errorLogs: {
          totalErrorTypes: errorLogs.length,
          errors: errorLogs,
          criticalIssues: errorLogs.filter(log => log.count > 5).length,
        },
        utilization: {
          faculty: {
            average: Math.round(avgFacultyUtilization * 100) / 100,
            topUtilized: facultyUtilization.slice(0, 5),
            underutilized: facultyUtilization.filter(f => f.utilizationPercentage < 50).length,
          },
          room: {
            average: Math.round(avgRoomUtilization * 100) / 100,
            topUtilized: roomUtilization.slice(0, 5),
            underutilized: roomUtilization.filter(r => r.utilizationPercentage < 30).length,
          },
        },
        departmentStats: {
          students: studentsByDepartment,
          faculty: facultyByDepartment,
          courses: coursesByDepartment,
        },
        systemHealth,
        recommendations,
        lastUpdated: new Date(),
      },
    });
  } catch (error: any) {
    console.error('Dashboard summary error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
}
