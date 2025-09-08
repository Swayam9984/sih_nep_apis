import { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '../../../../lib/mongodb';
import Timetable from '../../../../models/Timetable';
import Course from '../../../../models/Course';
import Faculty from '../../../../models/Faculty';
import Room from '../../../../models/Room';
import Timeslot from '../../../../models/Timeslot';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { ApiResponse } from '../../../../lib/types';

// Extend jsPDF type to include autoTable
declare module 'jspdf' {
  interface jsPDF {
    autoTable: (options: any) => jsPDF;
  }
}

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

    // Create PDF
    const doc = new jsPDF();
    
    // Add title
    doc.setFontSize(20);
    doc.text(timetable.name, 14, 22);
    
    doc.setFontSize(12);
    doc.text(`Semester: ${timetable.semester} | Year: ${timetable.year}`, 14, 30);
    doc.text(`Generated: ${new Date(timetable.generatedAt).toLocaleDateString()}`, 14, 36);

    // Group slots by day
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const slotsByDay: { [key: string]: any[] } = {};
    
    days.forEach(day => {
      slotsByDay[day] = populatedSlots.filter(slot => slot.day === day);
    });

    // Create timetable table
    const tableData: any[] = [];
    const timeSlots = [...new Set(populatedSlots.map(slot => slot.startTime))].sort();

    // Add header row
    const headerRow = ['Time', ...days];
    tableData.push(headerRow);

    // Add time slot rows
    timeSlots.forEach(timeSlot => {
      const row = [timeSlot];
      days.forEach(day => {
        const daySlots = slotsByDay[day].filter(slot => slot.startTime === timeSlot);
        if (daySlots.length > 0) {
          const slot = daySlots[0]; // Take first slot if multiple
          const cellText = `${slot.course.courseCode}/n${slot.course.courseName}/n${slot.faculty.firstName} ${slot.faculty.lastName}/n${slot.room.roomNumber}`;
          row.push(cellText);
        } else {
          row.push('');
        }
      });
      tableData.push(row);
    });

    // Add table to PDF
    doc.autoTable({
      head: [tableData[0]],
      body: tableData.slice(1),
      startY: 50,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [41, 128, 185] },
      alternateRowStyles: { fillColor: [245, 245, 245] },
      columnStyles: {
        0: { cellWidth: 20 },
        1: { cellWidth: 25 },
        2: { cellWidth: 25 },
        3: { cellWidth: 25 },
        4: { cellWidth: 25 },
        5: { cellWidth: 25 },
        6: { cellWidth: 25 },
        7: { cellWidth: 25 },
      },
    });

    // Add conflicts section if any
    if (timetable.conflicts && timetable.conflicts.length > 0) {
      doc.addPage();
      doc.setFontSize(16);
      doc.text('Conflicts', 14, 22);
      
      const conflictData = timetable.conflicts.map((conflict: any) => [
        conflict.type,
        conflict.course,
        conflict.message,
      ]);

      doc.autoTable({
        head: [['Type', 'Course', 'Message']],
        body: conflictData,
        startY: 30,
        styles: { fontSize: 10 },
        headStyles: { fillColor: [231, 76, 60] },
      });
    }

    // Set response headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${timetable.name.replace(/\s+/g, '_')}.pdf"`);

    // Send PDF
    const pdfBuffer = doc.output('arraybuffer');
    res.send(Buffer.from(pdfBuffer));
  } catch (error: any) {
    console.error('PDF export error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
}
