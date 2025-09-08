import mongoose, { Document, Schema } from 'mongoose';

export interface IAvailability {
  day: string;
  startTime: string;
  endTime: string;
}

export interface IFaculty extends Document {
  userId?: string;
  employeeId?: string;
  facultyId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  department: string;
  designation: string;
  subjects: string[];
  availability: IAvailability[];
  maxHoursPerWeek: number;
  isActive?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const AvailabilitySchema = new Schema<IAvailability>({
  day: {
    type: String,
    required: true,
    enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  },
  startTime: {
    type: String,
    required: true,
  },
  endTime: {
    type: String,
    required: true,
  },
});

const FacultySchema = new Schema<IFaculty>({
  userId: {
    type: String,
    unique: true,
    sparse: true, // Allows multiple null values
    trim: true,
  },
  employeeId: {
    type: String,
    unique: true,
    sparse: true, // Allows multiple null values
    trim: true,
  },
  facultyId: {
    type: String,
    required: [true, 'Faculty ID is required'],
    unique: true,
    trim: true,
  },
  firstName: {
    type: String,
    required: [true, 'First name is required'],
    trim: true,
  },
  lastName: {
    type: String,
    required: [true, 'Last name is required'],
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
  department: {
    type: String,
    required: [true, 'Department is required'],
    trim: true,
  },
  designation: {
    type: String,
    required: [true, 'Designation is required'],
    trim: true,
  },
  subjects: [{
    type: String,
    trim: true,
  }],
  availability: [AvailabilitySchema],
  maxHoursPerWeek: {
    type: Number,
    required: [true, 'Max hours per week is required'],
    min: 1,
    max: 40,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
});

export default mongoose.models.Faculty || mongoose.model<IFaculty>('Faculty', FacultySchema);
