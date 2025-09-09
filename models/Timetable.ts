import mongoose, { Document, Schema } from 'mongoose';

export interface ITimetableSlot {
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

export interface IAnalytics {
  facultyUtilization: any[];
  roomUtilization: any[];
  studentLoad: any[];
}

export interface ITimetable extends Document {
  name: string;
  semester: number;
  year: number;
  slots: ITimetableSlot[];
  status: 'draft' | 'published' | 'archived';
  generatedAt: Date;
  createdBy: string;
  conflicts: any[];
  analytics: IAnalytics;
  createdAt: Date;
  updatedAt: Date;
}

const TimetableSlotSchema = new Schema<ITimetableSlot>({
  courseId: {
    type: String,
    required: true,
  },
  facultyId: {
    type: String,
    required: true,
  },
  roomId: {
    type: String,
    required: true,
  },
  timeslotId: {
    type: String,
    required: true,
  },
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
  semester: {
    type: Number,
    required: true,
  },
  year: {
    type: Number,
    required: true,
  },
  studentGroups: [{
    type: String,
  }],
});

const AnalyticsSchema = new Schema<IAnalytics>({
  facultyUtilization: [{
    facultyId: String,
    totalHours: Number,
    utilizationPercentage: Number,
  }],
  roomUtilization: [{
    roomId: String,
    totalHours: Number,
    utilizationPercentage: Number,
  }],
  studentLoad: [{
    studentId: String,
    totalHours: Number,
    courses: [String],
  }],
});

const TimetableSchema = new Schema<ITimetable>({
  name: {
    type: String,
    required: [true, 'Timetable name is required'],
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
    required: [true, 'Year is required'],
    min: 1,
    max: 4,
  },
  slots: [TimetableSlotSchema],
  status: {
    type: String,
    enum: ['draft', 'published', 'archived'],
    default: 'draft',
  },
  generatedAt: {
    type: Date,
    default: Date.now,
  },
  createdBy: {
    type: String,
    required: [true, 'Created by is required'],
  },
  conflicts: [{
    type: mongoose.Schema.Types.Mixed,
  }],
  analytics: AnalyticsSchema,
}, {
  timestamps: true,
});

export default mongoose.models.Timetable || mongoose.model<ITimetable>('Timetable', TimetableSchema);

