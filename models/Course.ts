import mongoose, { Document, Schema } from 'mongoose';

export interface ICourse extends Document {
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

const CourseSchema = new Schema<ICourse>({
  courseCode: {
    type: String,
    required: [true, 'Course code is required'],
    unique: true,
    trim: true,
    uppercase: true,
  },
  courseName: {
    type: String,
    required: [true, 'Course name is required'],
    trim: true,
  },
  department: {
    type: String,
    required: [true, 'Department is required'],
    trim: true,
  },
  credits: {
    type: Number,
    required: [true, 'Credits is required'],
    min: 1,
    max: 6,
  },
  semester: {
    type: Number,
    required: [true, 'Semester is required'],
    min: 1,
    max: 8,
  },
  year: {
    type: Number,
    required: [true, 'Year is required'],
    min: 1,
    max: 4,
  },
  type: {
    type: String,
    required: [true, 'Course type is required'],
    enum: ['core', 'elective', 'lab', 'project'],
  },
  prerequisites: [{
    type: String,
    trim: true,
  }],
  maxStudents: {
    type: Number,
    required: [true, 'Max students is required'],
    min: 1,
  },
  hoursPerWeek: {
    type: Number,
    required: [true, 'Hours per week is required'],
    min: 1,
    max: 10,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
});

export default mongoose.models.Course || mongoose.model<ICourse>('Course', CourseSchema);

