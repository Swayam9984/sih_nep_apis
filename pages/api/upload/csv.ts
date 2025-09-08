import { NextApiRequest, NextApiResponse } from 'next';
import multer from 'multer';
import csv from 'csv-parser';
import { Readable } from 'stream';
import dbConnect from '../../../lib/mongodb';
import Student from '../../../models/Student';
import Faculty from '../../../models/Faculty';
import Course from '../../../models/Course';
import Room from '../../../models/Room';
import Timeslot from '../../../models/Timeslot';
import { ApiResponse } from '../../../lib/types';

// Extend NextApiRequest to include file property
interface NextApiRequestWithFile extends NextApiRequest {
  file?: Express.Multer.File;
}

// Configure multer for memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
});

// Disable body parsing for this route
export const config = {
  api: {
    bodyParser: false,
  },
};

const runMiddleware = (req: NextApiRequest, res: NextApiResponse, fn: any) => {
  return new Promise((resolve, reject) => {
    fn(req, res, (result: any) => {
      if (result instanceof Error) {
        return reject(result);
      }
      return resolve(result);
    });
  });
};

export default async function handler(
  req: NextApiRequestWithFile,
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

    await runMiddleware(req, res, upload.single('file'));

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded',
      });
    }

    // Validate file type
    const allowedTypes = ['text/csv', 'application/csv', 'text/plain'];
    const fileExtension = req.file.originalname.split('.').pop()?.toLowerCase();
    
    if (!allowedTypes.includes(req.file.mimetype) && fileExtension !== 'csv') {
      return res.status(400).json({
        success: false,
        message: 'Invalid file type. Please upload a CSV file (.csv)',
        data: {
          receivedType: req.file.mimetype,
          fileName: req.file.originalname,
          allowedTypes: ['text/csv', 'application/csv', 'text/plain'],
          allowedExtensions: ['csv']
        }
      });
    }

    const { type } = req.query;
    const fileBuffer = req.file.buffer;
    const results: any[] = [];

    // Parse CSV file
    const stream = Readable.from(fileBuffer);
    
    await new Promise((resolve, reject) => {
      stream
        .pipe(csv())
        .on('data', (data) => {
          // Only add non-empty rows with valid data
          const hasData = Object.values(data).some(value => 
            value && value.toString().trim() && 
            !value.toString().includes('/x00') // Skip binary data
          );
          
          if (hasData) {
            // Check if this looks like CSV data (not binary)
            const keys = Object.keys(data);
            const hasValidKeys = keys.some(key => 
              key && key.length < 100 && // Reasonable key length
              !key.includes('/x00') && // No null bytes
              /^[a-zA-Z0-9_/s-]+$/.test(key) // Alphanumeric with spaces, underscores, hyphens
            );
            
            if (hasValidKeys) {
              results.push(data);
            }
          }
        })
        .on('end', resolve)
        .on('error', (error) => {
          console.error('CSV parsing error:', error);
          reject(error);
        });
    });

    if (results.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid CSV data found in the uploaded file',
        data: {
          fileName: req.file.originalname,
          fileType: req.file.mimetype,
          fileSize: req.file.size,
          suggestion: 'Please ensure you are uploading a valid CSV file with proper column headers and data rows'
        }
      });
    }

    let createdCount = 0;
    let errors: string[] = [];

    switch (type) {
      case 'students':
        for (let i = 0; i < results.length; i++) {
          const row = results[i];
          try {
            // Debug: Log the first few rows to see the data structure
            if (i < 3) {
              console.log(`Row ${i + 1} data:`, row);
            }

            // Clean and validate data
            const studentId = (row.studentId || row.student_id || row['Student ID'] || row['student_id'] || '').toString().trim();
            const firstName = (row.firstName || row.first_name || row['First Name'] || row['first_name'] || '').toString().trim();
            const lastName = (row.lastName || row.last_name || row['Last Name'] || row['last_name'] || '').toString().trim();
            const email = (row.email || row['Email'] || '').toString().trim();
            const phone = (row.phone || row['Phone'] || '').toString().trim();
            const course = (row.course || row['Course'] || '').toString().trim();
            
            // Parse semester and year with proper validation
            const semesterStr = (row.semester || row['Semester'] || '').toString().trim();
            const yearStr = (row.year || row['Year'] || '').toString().trim();
            
            const semester = semesterStr ? parseInt(semesterStr) : NaN;
            const year = yearStr ? parseInt(yearStr) : NaN;

            // Validate required fields
            if (!studentId) {
              throw new Error('Student ID is required');
            }
            if (!email) {
              throw new Error('Email is required');
            }
            if (!course) {
              throw new Error('Course is required');
            }
            if (isNaN(semester) || semester < 1 || semester > 8) {
              throw new Error(`Invalid semester: ${semesterStr}. Must be a number between 1 and 8`);
            }
            // Year is optional in the new schema
            if (yearStr && (isNaN(year) || year < 1 || year > 4)) {
              throw new Error(`Invalid year: ${yearStr}. Must be a number between 1 and 4`);
            }

            // Parse subjects
            const subjects = row.subjects || row['Subjects'] || '';
            const subjectsArray = subjects ? subjects.split(',').map((s: string) => s.trim()).filter((s: string) => s) : [];

            const student = new Student({
              studentId,
              firstName: firstName || undefined,
              lastName: lastName || undefined,
              email,
              phone: phone || undefined,
              course,
              semester,
              year: yearStr ? year : undefined,
              subjects: subjectsArray,
            });
            
            await student.save();
            createdCount++;
          } catch (error: any) {
            errors.push(`Row ${i + 1}: ${error.message}`);
          }
        }
        break;

      case 'faculty':
        for (let i = 0; i < results.length; i++) {
          const row = results[i];
          try {
            // Debug: Log the first few rows to see the data structure
            if (i < 3) {
              console.log(`Faculty Row ${i + 1} data:`, row);
            }

            // Clean and validate data
            const facultyId = (row.facultyId || row.faculty_id || row['Faculty ID'] || row['faculty_id'] || '').toString().trim();
            const firstName = (row.firstName || row.first_name || row['First Name'] || row['first_name'] || '').toString().trim();
            const lastName = (row.lastName || row.last_name || row['Last Name'] || row['last_name'] || '').toString().trim();
            const email = (row.email || row['Email'] || '').toString().trim();
            const phone = (row.phone || row['Phone'] || '').toString().trim();
            const department = (row.department || row['Department'] || '').toString().trim();
            const designation = (row.designation || row['Designation'] || '').toString().trim();
            
            // Parse maxHoursPerWeek with proper validation
            const maxHoursStr = (row.maxHoursPerWeek || row.max_hours_per_week || row['Max Hours Per Week'] || '').toString().trim();
            const maxHoursPerWeek = maxHoursStr ? parseInt(maxHoursStr) : NaN;

            // Validate required fields
            if (!facultyId) {
              throw new Error('Faculty ID is required');
            }
            if (!firstName) {
              throw new Error('First name is required');
            }
            if (!lastName) {
              throw new Error('Last name is required');
            }
            if (!email) {
              throw new Error('Email is required');
            }
            if (!department) {
              throw new Error('Department is required');
            }
            if (!designation) {
              throw new Error('Designation is required');
            }
            if (isNaN(maxHoursPerWeek) || maxHoursPerWeek < 1 || maxHoursPerWeek > 60) {
              throw new Error(`Invalid max hours per week: ${maxHoursStr}. Must be a number between 1 and 60`);
            }

            // Parse availability
            let availability = [];
            const availabilityStr = row.availability || row['Availability'] || '';
            if (availabilityStr) {
              try {
                availability = JSON.parse(availabilityStr);
              } catch (e) {
                console.log(`Warning: Could not parse availability for row ${i + 1}:`, availabilityStr);
                availability = [];
              }
            }

            // Parse subjects
            const subjects = row.subjects || row['Subjects'] || '';
            const subjectsArray = subjects ? subjects.split(',').map((s: string) => s.trim()).filter((s: string) => s) : [];

            const faculty = new Faculty({
              facultyId,
              firstName,
              lastName,
              email,
              phone: phone || undefined,
              department,
              designation,
              subjects: subjectsArray,
              availability,
              maxHoursPerWeek,
            });
            
            await faculty.save();
            createdCount++;
          } catch (error: any) {
            errors.push(`Row ${i + 1}: ${error.message}`);
          }
        }
        break;

      case 'courses':
        for (const row of results) {
          try {
            const course = new Course({
              courseCode: row.courseCode || row.course_code,
              courseName: row.courseName || row.course_name,
              department: row.department,
              credits: parseInt(row.credits),
              semester: parseInt(row.semester),
              year: parseInt(row.year),
              type: row.type,
              prerequisites: row.prerequisites ? row.prerequisites.split(',').map((s: string) => s.trim()) : [],
              maxStudents: parseInt(row.maxStudents || row.max_students),
              hoursPerWeek: parseInt(row.hoursPerWeek || row.hours_per_week),
            });
            await course.save();
            createdCount++;
          } catch (error: any) {
            errors.push(`Row ${results.indexOf(row) + 1}: ${error.message}`);
          }
        }
        break;

      case 'rooms':
        for (const row of results) {
          try {
            const room = new Room({
              roomNumber: row.roomNumber || row.room_number,
              roomName: row.roomName || row.room_name,
              building: row.building,
              floor: parseInt(row.floor),
              capacity: parseInt(row.capacity),
              type: row.type,
              equipment: row.equipment ? row.equipment.split(',').map((s: string) => s.trim()) : [],
            });
            await room.save();
            createdCount++;
          } catch (error: any) {
            errors.push(`Row ${results.indexOf(row) + 1}: ${error.message}`);
          }
        }
        break;

      case 'timeslots':
        for (const row of results) {
          try {
            const timeslot = new Timeslot({
              day: row.day,
              startTime: row.startTime || row.start_time,
              endTime: row.endTime || row.end_time,
            });
            await timeslot.save();
            createdCount++;
          } catch (error: any) {
            errors.push(`Row ${results.indexOf(row) + 1}: ${error.message}`);
          }
        }
        break;

      default:
        return res.status(400).json({
          success: false,
          message: 'Invalid type. Must be one of: students, faculty, courses, rooms, timeslots',
        });
    }

    res.status(200).json({
      success: true,
      message: `CSV upload completed. ${createdCount} records created successfully.`,
      data: {
        totalRecords: results.length,
        createdCount,
        errorCount: errors.length,
        errors: errors.length > 0 ? errors : undefined,
      },
    });
  } catch (error: any) {
    console.error('CSV upload error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
}
