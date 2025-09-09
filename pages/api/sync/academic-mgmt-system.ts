import { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '../../../lib/mongodb';
import Timetable from '../../../models/Timetable';
import Course from '../../../models/Course';
import Faculty from '../../../models/Faculty';
import Room from '../../../models/Room';
import Student from '../../../models/Student';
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

    const { timetableId, syncType, targetSystem } = req.body;

    if (!timetableId) {
      return res.status(400).json({
        success: false,
        message: 'Timetable ID is required',
      });
    }

    const timetable = await Timetable.findById(timetableId);
    if (!timetable) {
      return res.status(404).json({
        success: false,
        message: 'Timetable not found',
      });
    }

    // Populate timetable data
    const populatedSlots = await Promise.all(
      timetable.slots.map(async (slot: any) => {
        const [course, faculty, room] = await Promise.all([
          Course.findById(slot.courseId).select('courseCode courseName department credits type'),
          Faculty.findById(slot.facultyId).select('firstName lastName facultyId department email'),
          Room.findById(slot.roomId).select('roomNumber roomName building floor capacity type'),
        ]);

        return {
          ...slot.toObject(),
          course,
          faculty,
          room,
        };
      })
    );

    let syncResult: any = {};

    switch (syncType) {
      case 'full_export':
        syncResult = await performFullExport(timetable, populatedSlots, targetSystem);
        break;
      
      case 'schedule_only':
        syncResult = await performScheduleExport(timetable, populatedSlots, targetSystem);
        break;
      
      case 'faculty_schedule':
        syncResult = await performFacultyScheduleExport(timetable, populatedSlots, targetSystem);
        break;
      
      case 'room_booking':
        syncResult = await performRoomBookingExport(timetable, populatedSlots, targetSystem);
        break;
      
      case 'student_timetable':
        syncResult = await performStudentTimetableExport(timetable, populatedSlots, targetSystem);
        break;
      
      default:
        return res.status(400).json({
          success: false,
          message: 'Invalid sync type',
        });
    }

    // Log sync activity
    timetable.syncHistory = timetable.syncHistory || [];
    timetable.syncHistory.push({
      syncType,
      targetSystem,
      timestamp: new Date(),
      status: syncResult.success ? 'success' : 'failed',
      recordsProcessed: syncResult.recordsProcessed || 0,
      errors: syncResult.errors || [],
    });

    await timetable.save();

    res.status(200).json({
      success: true,
      message: 'Sync completed successfully',
      data: {
        syncType,
        targetSystem,
        timetableId,
        result: syncResult,
        syncTimestamp: new Date(),
      },
    });
  } catch (error: any) {
    console.error('Academic system sync error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
}

async function performFullExport(timetable: any, slots: any[], targetSystem: string) {
  const exportData = {
    timetable: {
      id: timetable._id,
      name: timetable.name,
      semester: timetable.semester,
      year: timetable.year,
      status: timetable.status,
      generatedAt: timetable.generatedAt,
    },
    slots: slots.map(slot => ({
      id: slot._id,
      day: slot.day,
      startTime: slot.startTime,
      endTime: slot.endTime,
      course: {
        code: slot.course.courseCode,
        name: slot.course.courseName,
        department: slot.course.department,
        credits: slot.course.credits,
        type: slot.course.type,
      },
      faculty: {
        id: slot.faculty.facultyId,
        name: `${slot.faculty.firstName} ${slot.faculty.lastName}`,
        department: slot.faculty.department,
        email: slot.faculty.email,
      },
      room: {
        number: slot.room.roomNumber,
        name: slot.room.roomName,
        building: slot.room.building,
        floor: slot.room.floor,
        capacity: slot.room.capacity,
        type: slot.room.type,
      },
      semester: slot.semester,
      year: slot.year,
      studentGroups: slot.studentGroups,
    })),
    conflicts: timetable.conflicts,
    analytics: timetable.analytics,
  };

  // Simulate API call to target system
  const mockApiCall = await simulateApiCall(targetSystem, 'full_export', exportData);

  return {
    success: mockApiCall.success,
    recordsProcessed: slots.length,
    targetSystem,
    apiResponse: mockApiCall.response,
    errors: mockApiCall.errors || [],
  };
}

async function performScheduleExport(timetable: any, slots: any[], targetSystem: string) {
  const scheduleData = {
    timetableId: timetable._id,
    semester: timetable.semester,
    year: timetable.year,
    schedule: slots.map(slot => ({
      day: slot.day,
      startTime: slot.startTime,
      endTime: slot.endTime,
      courseCode: slot.course.courseCode,
      facultyId: slot.faculty.facultyId,
      roomNumber: slot.room.roomNumber,
    })),
  };

  const mockApiCall = await simulateApiCall(targetSystem, 'schedule_export', scheduleData);

  return {
    success: mockApiCall.success,
    recordsProcessed: slots.length,
    targetSystem,
    apiResponse: mockApiCall.response,
    errors: mockApiCall.errors || [],
  };
}

async function performFacultyScheduleExport(timetable: any, slots: any[], targetSystem: string) {
  const facultySchedules: { [key: string]: any[] } = {};

  slots.forEach(slot => {
    const facultyId = slot.faculty.facultyId;
    if (!facultySchedules[facultyId]) {
      facultySchedules[facultyId] = [];
    }
    facultySchedules[facultyId].push({
      day: slot.day,
      startTime: slot.startTime,
      endTime: slot.endTime,
      courseCode: slot.course.courseCode,
      courseName: slot.course.courseName,
      roomNumber: slot.room.roomNumber,
    });
  });

  const facultyData = Object.entries(facultySchedules).map(([facultyId, schedule]) => ({
    facultyId,
    facultyName: schedule[0]?.facultyName || 'Unknown',
    schedule,
    totalHours: schedule.length * 2, // Assuming 2-hour slots
  }));

  const mockApiCall = await simulateApiCall(targetSystem, 'faculty_schedule', facultyData);

  return {
    success: mockApiCall.success,
    recordsProcessed: facultyData.length,
    targetSystem,
    apiResponse: mockApiCall.response,
    errors: mockApiCall.errors || [],
  };
}

async function performRoomBookingExport(timetable: any, slots: any[], targetSystem: string) {
  const roomBookings: { [key: string]: any[] } = {};

  slots.forEach(slot => {
    const roomNumber = slot.room.roomNumber;
    if (!roomBookings[roomNumber]) {
      roomBookings[roomNumber] = [];
    }
    roomBookings[roomNumber].push({
      day: slot.day,
      startTime: slot.startTime,
      endTime: slot.endTime,
      courseCode: slot.course.courseCode,
      facultyId: slot.faculty.facultyId,
      capacity: slot.room.capacity,
    });
  });

  const roomData = Object.entries(roomBookings).map(([roomNumber, bookings]) => ({
    roomNumber,
    roomName: bookings[0]?.roomName || 'Unknown',
    building: bookings[0]?.building || 'Unknown',
    bookings,
    utilization: bookings.length * 2, // Assuming 2-hour slots
  }));

  const mockApiCall = await simulateApiCall(targetSystem, 'room_booking', roomData);

  return {
    success: mockApiCall.success,
    recordsProcessed: roomData.length,
    targetSystem,
    apiResponse: mockApiCall.response,
    errors: mockApiCall.errors || [],
  };
}

async function performStudentTimetableExport(timetable: any, slots: any[], targetSystem: string) {
  // Get students for this semester and year
  const students = await Student.find({
    semester: timetable.semester,
    year: timetable.year,
    isActive: true,
  });

  const studentTimetables = students.map(student => {
    const studentSlots = slots.filter(slot => 
      slot.studentGroups.some((group: string) => 
        group.includes(student.course) || group.includes(student.studentId)
      )
    );

    return {
      studentId: student.studentId,
      studentName: `${student.firstName} ${student.lastName}`,
      course: student.course,
      semester: student.semester,
      year: student.year,
      timetable: studentSlots.map(slot => ({
        day: slot.day,
        startTime: slot.startTime,
        endTime: slot.endTime,
        courseCode: slot.course.courseCode,
        courseName: slot.course.courseName,
        facultyName: `${slot.faculty.firstName} ${slot.faculty.lastName}`,
        roomNumber: slot.room.roomNumber,
        roomName: slot.room.roomName,
      })),
    };
  });

  const mockApiCall = await simulateApiCall(targetSystem, 'student_timetable', studentTimetables);

  return {
    success: mockApiCall.success,
    recordsProcessed: studentTimetables.length,
    targetSystem,
    apiResponse: mockApiCall.response,
    errors: mockApiCall.errors || [],
  };
}

async function simulateApiCall(targetSystem: string, endpoint: string, data: any) {
  // Simulate API call to external system
  // In real implementation, this would make actual HTTP requests
  
  const delay = Math.random() * 1000 + 500; // 500-1500ms delay
  await new Promise(resolve => setTimeout(resolve, delay));

  // Simulate success/failure
  const success = Math.random() > 0.1; // 90% success rate

  if (success) {
    return {
      success: true,
      response: {
        status: 'success',
        message: `Data synced successfully to ${targetSystem}`,
        timestamp: new Date(),
        recordsReceived: Array.isArray(data) ? data.length : 1,
      },
    };
  } else {
    return {
      success: false,
      response: {
        status: 'error',
        message: `Failed to sync to ${targetSystem}`,
        error: 'Connection timeout',
      },
      errors: ['Connection timeout', 'Retry required'],
    };
  }
}

