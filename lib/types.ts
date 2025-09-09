export interface User {
  _id: string;
  email: string;
  password: string;
  role: 'admin' | 'faculty' | 'student';
  firstName: string;
  lastName: string;
  phone?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Student {
  _id: string;
  studentId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  course: string;
  semester: number;
  year: number;
  subjects: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Faculty {
  _id: string;
  facultyId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  department: string;
  designation: string;
  subjects: string[];
  availability: {
    day: string;
    startTime: string;
    endTime: string;
  }[];
  maxHoursPerWeek: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Course {
  _id: string;
  courseCode: string;
  courseName: string;
  department: string;
  credits: number;
  semester: number;
  year: number;
  type: 'core' | 'elective' | 'lab' | 'project';
  prerequisites: string[];
  maxStudents: number;
  hoursPerWeek: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Room {
  _id: string;
  roomNumber: string;
  roomName: string;
  building: string;
  floor: number;
  capacity: number;
  type: 'lecture' | 'lab' | 'seminar' | 'conference';
  equipment: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Timeslot {
  _id: string;
  day: string;
  startTime: string;
  endTime: string;
  duration: number; // in minutes
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface TimetableSlot {
  _id: string;
  courseId: string;
  facultyId: string;
  roomId: string;
  timeslotId: string;
  day: string;
  startTime: string;
  endTime: string;
  semester: number;
  year: number;
  studentGroups: string[];
}

export interface Timetable {
  _id: string;
  name: string;
  semester: number;
  year: number;
  slots: TimetableSlot[];
  status: 'draft' | 'published' | 'archived';
  generatedAt: Date;
  createdBy: string;
  conflicts: any[];
  analytics: {
    facultyUtilization: any[];
    roomUtilization: any[];
    studentLoad: any[];
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  search?: string;
}

