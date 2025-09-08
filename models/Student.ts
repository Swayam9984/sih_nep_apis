import mongoose, { Document, Schema } from 'mongoose';

export interface IStudent extends Document {
  userId?: string;
  studentId: string;
  firstName?: string;
  lastName?: string;
  email: string;
  phone?: string;
  course: string;
  semester: number;
  year?: number;
  batch?: number;
  subjects?: string[];
  cgpa?: number;
  specialization?: string;
  interests?: string[];
  skills?: string[];
  isLookingForInternship?: boolean;
  isLookingForMentorship?: boolean;
  preferredIndustries?: string[];
  preferredLocations?: string[];
  isActive?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const StudentSchema = new Schema<IStudent>({
  userId: {
    type: String,
    unique: true,
    sparse: true, // Allows multiple null values
    trim: true,
  },
  studentId: {
    type: String,
    required: [true, 'Student ID is required'],
    unique: true,
    trim: true,
  },
  firstName: {
    type: String,
    trim: true,
  },
  lastName: {
    type: String,
    trim: true,
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
  },
  phone: {
    type: String,
    trim: true,
  },
  course: {
    type: String,
    required: [true, 'Course is required'],
    trim: true,
  },
  semester: {
    type: Number,
    required: [true, 'Semester is required'],
    min: 1,
    max: 8,
  },
  year: {
    type: Number,
    min: 1,
    max: 4,
  },
  batch: {
    type: Number,
    trim: true,
  },
  subjects: [{
    type: String,
    trim: true,
  }],
  cgpa: {
    type: Number,
    min: 0,
    max: 10,
  },
  specialization: {
    type: String,
    trim: true,
  },
  interests: [{
    type: String,
    trim: true,
  }],
  skills: [{
    type: String,
    trim: true,
  }],
  isLookingForInternship: {
    type: Boolean,
    default: false,
  },
  isLookingForMentorship: {
    type: Boolean,
    default: false,
  },
  preferredIndustries: [{
    type: String,
    trim: true,
  }],
  preferredLocations: [{
    type: String,
    trim: true,
  }],
  isActive: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
});

export default mongoose.models.Student || mongoose.model<IStudent>('Student', StudentSchema);
