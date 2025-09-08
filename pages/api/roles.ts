import { NextApiRequest, NextApiResponse } from 'next';
import { ApiResponse } from '../../lib/types';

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
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access token required',
      });
    }

    const { verifyToken } = await import('../../lib/jwt');
    verifyToken(token);

    // Define roles and their permissions
    const roles = [
      {
        id: 'admin',
        name: 'Administrator',
        description: 'Full system access with all permissions',
        permissions: [
          'user_management',
          'student_management',
          'faculty_management',
          'course_management',
          'room_management',
          'timeslot_management',
          'timetable_generation',
          'timetable_editing',
          'conflict_resolution',
          'scenario_simulation',
          'data_export',
          'system_sync',
          'dashboard_access',
          'analytics_access',
          'bulk_upload',
          'system_configuration',
        ],
        level: 3,
      },
      {
        id: 'faculty',
        name: 'Faculty',
        description: 'Faculty member with limited administrative access',
        permissions: [
          'view_own_schedule',
          'view_students',
          'view_courses',
          'view_rooms',
          'view_timetables',
          'request_schedule_changes',
          'export_own_schedule',
          'view_analytics',
        ],
        level: 2,
      },
      {
        id: 'student',
        name: 'Student',
        description: 'Student with read-only access to relevant information',
        permissions: [
          'view_own_timetable',
          'view_courses',
          'view_faculty',
          'view_rooms',
          'export_own_timetable',
        ],
        level: 1,
      },
    ];

    // Define permission details
    const permissions = [
      {
        id: 'user_management',
        name: 'User Management',
        description: 'Create, read, update, and delete users',
        category: 'Administration',
      },
      {
        id: 'student_management',
        name: 'Student Management',
        description: 'Manage student profiles and data',
        category: 'Data Management',
      },
      {
        id: 'faculty_management',
        name: 'Faculty Management',
        description: 'Manage faculty profiles and availability',
        category: 'Data Management',
      },
      {
        id: 'course_management',
        name: 'Course Management',
        description: 'Manage courses and curriculum',
        category: 'Data Management',
      },
      {
        id: 'room_management',
        name: 'Room Management',
        description: 'Manage rooms and infrastructure',
        category: 'Data Management',
      },
      {
        id: 'timeslot_management',
        name: 'Timeslot Management',
        description: 'Manage time slots and scheduling periods',
        category: 'Data Management',
      },
      {
        id: 'timetable_generation',
        name: 'Timetable Generation',
        description: 'Generate new timetables using AI algorithms',
        category: 'Scheduling',
      },
      {
        id: 'timetable_editing',
        name: 'Timetable Editing',
        description: 'Edit and modify existing timetables',
        category: 'Scheduling',
      },
      {
        id: 'conflict_resolution',
        name: 'Conflict Resolution',
        description: 'Resolve scheduling conflicts automatically or manually',
        category: 'Scheduling',
      },
      {
        id: 'scenario_simulation',
        name: 'Scenario Simulation',
        description: 'Run what-if scenarios and simulations',
        category: 'Scheduling',
      },
      {
        id: 'data_export',
        name: 'Data Export',
        description: 'Export timetables and data in various formats',
        category: 'Export',
      },
      {
        id: 'system_sync',
        name: 'System Synchronization',
        description: 'Sync data with external academic management systems',
        category: 'Integration',
      },
      {
        id: 'dashboard_access',
        name: 'Dashboard Access',
        description: 'Access administrative dashboard and statistics',
        category: 'Analytics',
      },
      {
        id: 'analytics_access',
        name: 'Analytics Access',
        description: 'View detailed analytics and reports',
        category: 'Analytics',
      },
      {
        id: 'bulk_upload',
        name: 'Bulk Upload',
        description: 'Upload data in bulk via CSV/Excel files',
        category: 'Data Management',
      },
      {
        id: 'system_configuration',
        name: 'System Configuration',
        description: 'Configure system settings and parameters',
        category: 'Administration',
      },
      {
        id: 'view_own_schedule',
        name: 'View Own Schedule',
        description: 'View personal teaching schedule',
        category: 'Personal',
      },
      {
        id: 'view_students',
        name: 'View Students',
        description: 'View student information and lists',
        category: 'Information',
      },
      {
        id: 'view_courses',
        name: 'View Courses',
        description: 'View course information and details',
        category: 'Information',
      },
      {
        id: 'view_rooms',
        name: 'View Rooms',
        description: 'View room information and availability',
        category: 'Information',
      },
      {
        id: 'view_timetables',
        name: 'View Timetables',
        description: 'View generated timetables',
        category: 'Information',
      },
      {
        id: 'request_schedule_changes',
        name: 'Request Schedule Changes',
        description: 'Request changes to personal schedule',
        category: 'Personal',
      },
      {
        id: 'export_own_schedule',
        name: 'Export Own Schedule',
        description: 'Export personal schedule',
        category: 'Personal',
      },
      {
        id: 'view_own_timetable',
        name: 'View Own Timetable',
        description: 'View personal class timetable',
        category: 'Personal',
      },
      {
        id: 'view_faculty',
        name: 'View Faculty',
        description: 'View faculty information',
        category: 'Information',
      },
      {
        id: 'export_own_timetable',
        name: 'Export Own Timetable',
        description: 'Export personal timetable',
        category: 'Personal',
      },
    ];

    // Get role statistics
    const roleStats = {
      totalRoles: roles.length,
      totalPermissions: permissions.length,
      permissionCategories: [...new Set(permissions.map(p => p.category))],
    };

    res.status(200).json({
      success: true,
      message: 'Roles and permissions retrieved successfully',
      data: {
        roles,
        permissions,
        statistics: roleStats,
        accessLevels: {
          1: 'Basic Access',
          2: 'Standard Access',
          3: 'Full Access',
        },
      },
    });
  } catch (error: any) {
    console.error('Roles API error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
}
