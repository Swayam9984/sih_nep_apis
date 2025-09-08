import { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '../../../../lib/mongodb';
import Timetable from '../../../../models/Timetable';
import Course from '../../../../models/Course';
import Faculty from '../../../../models/Faculty';
import Room from '../../../../models/Room';
import Timeslot from '../../../../models/Timeslot';
import * as XLSX from 'xlsx';
import { ApiResponse } from '../../../../lib/types';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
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

    const { verifyToken } = await import('../../../../lib/jwt');
    verifyToken(token);

    const { id } = req.query;

    const timetable = await Timetable.findById(id);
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

    // Create workbook
    const workbook = XLSX.utils.book_new();

    // Create main timetable sheet
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const timeSlots = [...new Set(populatedSlots.map(slot => slot.startTime))].sort();
    
    // Create timetable matrix
    const timetableData: any[][] = [];
    
    // Add header row
    timetableData.push(['Time', ...days]);
    
    // Add time slot rows
    timeSlots.forEach(timeSlot => {
      const row = [timeSlot];
      days.forEach(day => {
        const daySlots = populatedSlots.filter(slot => 
          slot.day === day && slot.startTime === timeSlot
        );
        
        if (daySlots.length > 0) {
          const slot = daySlots[0]; // Take first slot if multiple
          const cellText = `${slot.course.courseCode} - ${slot.course.courseName}/n${slot.faculty.firstName} ${slot.faculty.lastName}/n${slot.room.roomNumber}`;
          row.push(cellText);
        } else {
          row.push('');
        }
      });
      timetableData.push(row);
    });

    const timetableSheet = XLSX.utils.aoa_to_sheet(timetableData);
    XLSX.utils.book_append_sheet(workbook, timetableSheet, 'Timetable');

    // Create detailed slots sheet
    const slotsData = populatedSlots.map(slot => ({
      'Day': slot.day,
      'Start Time': slot.startTime,
      'End Time': slot.endTime,
      'Course Code': slot.course.courseCode,
      'Course Name': slot.course.courseName,
      'Faculty': `${slot.faculty.firstName} ${slot.faculty.lastName}`,
      'Faculty ID': slot.faculty.facultyId,
      'Room': slot.room.roomNumber,
      'Room Name': slot.room.roomName,
      'Building': slot.room.building,
      'Floor': slot.room.floor,
      'Capacity': slot.room.capacity,
      'Semester': slot.semester,
      'Year': slot.year,
    }));

    const slotsSheet = XLSX.utils.json_to_sheet(slotsData);
    XLSX.utils.book_append_sheet(workbook, slotsSheet, 'Detailed Slots');

    // Create conflicts sheet if any
    if (timetable.conflicts && timetable.conflicts.length > 0) {
      const conflictsData = timetable.conflicts.map((conflict: any) => ({
        'Type': conflict.type,
        'Course': conflict.course,
        'Message': conflict.message,
      }));

      const conflictsSheet = XLSX.utils.json_to_sheet(conflictsData);
      XLSX.utils.book_append_sheet(workbook, conflictsSheet, 'Conflicts');
    }

    // Create analytics sheet
    if (timetable.analytics) {
      const analyticsData = [
        ['Faculty Utilization'],
        ['Faculty ID', 'Total Hours', 'Utilization %'],
        ...timetable.analytics.facultyUtilization.map((f: any) => [
          f.facultyId,
          f.totalHours,
          f.utilizationPercentage.toFixed(2),
        ]),
        [''],
        ['Room Utilization'],
        ['Room ID', 'Total Hours', 'Utilization %'],
        ...timetable.analytics.roomUtilization.map((r: any) => [
          r.roomId,
          r.totalHours,
          r.utilizationPercentage.toFixed(2),
        ]),
      ];

      const analyticsSheet = XLSX.utils.aoa_to_sheet(analyticsData);
      XLSX.utils.book_append_sheet(workbook, analyticsSheet, 'Analytics');
    }

    // Generate Excel file
    const excelBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    // Set response headers
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${timetable.name.replace(/\s+/g, '_')}.xlsx"`);

    // Send Excel file
    res.send(excelBuffer);
  } catch (error: any) {
    console.error('Excel export error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
}
