import mongoose, { Document, Schema } from 'mongoose';

export interface ITimeslot extends Document {
  day: string;
  startTime: string;
  endTime: string;
  duration: number; // in minutes
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const TimeslotSchema = new Schema<ITimeslot>({
  day: {
    type: String,
    required: [true, 'Day is required'],
    enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  },
  startTime: {
    type: String,
    required: [true, 'Start time is required'],
    match: /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/,
  },
  endTime: {
    type: String,
    required: [true, 'End time is required'],
    match: /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/,
  },
  duration: {
    type: Number,
    required: false, // Will be calculated automatically
    min: 30,
    max: 180,
    default: undefined, // Explicitly set as undefined initially
  },
  isActive: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
});

// Calculate duration before saving
TimeslotSchema.pre('save', function (next) {
  // Always calculate duration if startTime and endTime are present
  if (this.startTime && this.endTime) {
    const start = new Date(`2000-01-01T${this.startTime}:00`);
    const end = new Date(`2000-01-01T${this.endTime}:00`);
    const calculatedDuration = Math.round((end.getTime() - start.getTime()) / (1000 * 60));
    
    // Set duration regardless of validation - let mongoose validation handle it
    this.duration = calculatedDuration;
    
    // Check if duration is valid after calculation
    if (calculatedDuration <= 0) {
      return next(new Error('End time must be after start time'));
    }
    if (calculatedDuration < 30) {
      return next(new Error('Duration must be at least 30 minutes'));
    }
    if (calculatedDuration > 180) {
      return next(new Error('Duration cannot exceed 180 minutes'));
    }
  } else {
    return next(new Error('Both startTime and endTime are required'));
  }
  next();
});

// Clear any existing model to avoid caching issues
if (mongoose.models.Timeslot) {
  delete mongoose.models.Timeslot;
}

export default mongoose.model<ITimeslot>('Timeslot', TimeslotSchema);
