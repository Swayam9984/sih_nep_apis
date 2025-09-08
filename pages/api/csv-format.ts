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

  const { type } = req.query;

  const formats = {
    students: {
      description: 'Student data format',
      requiredColumns: [
        'studentId',
        'firstName', 
        'lastName',
        'email',
        'course',
        'semester',
        'year'
      ],
      optionalColumns: [
        'phone',
        'subjects'
      ],
      sampleData: {
        studentId: 'STU001',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        phone: '+1234567890',
        course: 'Computer Science',
        semester: 2,
        year: 1,
        subjects: 'Mathematics,Programming,Data Structures'
      },
      notes: [
        'studentId must be unique',
        'email must be unique and valid',
        'semester must be between 1 and 8',
        'year must be between 1 and 4',
        'subjects should be comma-separated if provided'
      ]
    },
    faculty: {
      description: 'Faculty data format',
      requiredColumns: [
        'facultyId',
        'firstName',
        'lastName', 
        'email',
        'department',
        'designation',
        'maxHoursPerWeek'
      ],
      optionalColumns: [
        'phone',
        'subjects',
        'availability'
      ],
      sampleData: {
        facultyId: 'FAC001',
        firstName: 'Dr. Sarah',
        lastName: 'Johnson',
        email: 'sarah.johnson@university.edu',
        phone: '+1234567890',
        department: 'Computer Science',
        designation: 'Professor',
        subjects: 'Data Structures,Algorithms,Database Systems',
        maxHoursPerWeek: 40,
        availability: '[{"day":"Monday","startTime":"09:00","endTime":"17:00"},{"day":"Tuesday","startTime":"09:00","endTime":"17:00"}]'
      },
      notes: [
        'facultyId must be unique',
        'email must be unique and valid',
        'maxHoursPerWeek must be between 1 and 60',
        'availability should be valid JSON array if provided',
        'subjects should be comma-separated if provided'
      ]
    },
    courses: {
      description: 'Course data format',
      requiredColumns: [
        'courseCode',
        'courseName',
        'department',
        'credits',
        'semester',
        'year',
        'type',
        'maxStudents',
        'hoursPerWeek'
      ],
      optionalColumns: [
        'prerequisites'
      ],
      sampleData: {
        courseCode: 'CS101',
        courseName: 'Introduction to Programming',
        department: 'Computer Science',
        credits: 3,
        semester: 1,
        year: 1,
        type: 'core',
        prerequisites: 'Mathematics',
        maxStudents: 50,
        hoursPerWeek: 3
      }
    },
    rooms: {
      description: 'Room data format',
      requiredColumns: [
        'roomNumber',
        'roomName',
        'building',
        'floor',
        'capacity',
        'type'
      ],
      optionalColumns: [
        'equipment'
      ],
      sampleData: {
        roomNumber: 'A101',
        roomName: 'Lecture Hall A101',
        building: 'Building A',
        floor: 1,
        capacity: 50,
        type: 'lecture',
        equipment: 'projector,whiteboard,air_conditioning'
      }
    },
    timeslots: {
      description: 'Timeslot data format',
      requiredColumns: [
        'day',
        'startTime',
        'endTime'
      ],
      sampleData: {
        day: 'Monday',
        startTime: '09:00',
        endTime: '11:00'
      },
      notes: [
        'day must be one of: Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday',
        'startTime and endTime must be in HH:MM format',
        'duration will be calculated automatically'
      ]
    }
  };

  if (!type || !formats[type as keyof typeof formats]) {
    return res.status(400).json({
      success: false,
      message: 'Invalid type. Must be one of: students, faculty, courses, rooms, timeslots',
      data: {
        availableTypes: Object.keys(formats)
      }
    });
  }

  res.status(200).json({
    success: true,
    message: `CSV format for ${type}`,
    data: formats[type as keyof typeof formats]
  });
}
