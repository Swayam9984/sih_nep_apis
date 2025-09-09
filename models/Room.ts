import mongoose, { Document, Schema } from 'mongoose';

export interface IRoom extends Document {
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

const RoomSchema = new Schema<IRoom>({
  roomNumber: {
    type: String,
    required: [true, 'Room number is required'],
    unique: true,
    trim: true,
  },
  roomName: {
    type: String,
    required: [true, 'Room name is required'],
    trim: true,
  },
  building: {
    type: String,
    required: [true, 'Building is required'],
    trim: true,
  },
  floor: {
    type: Number,
    required: [true, 'Floor is required'],
    min: 0,
  },
  capacity: {
    type: Number,
    required: [true, 'Capacity is required'],
    min: 1,
  },
  type: {
    type: String,
    required: [true, 'Room type is required'],
    enum: ['lecture', 'lab', 'seminar', 'conference'],
  },
  equipment: [{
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

export default mongoose.models.Room || mongoose.model<IRoom>('Room', RoomSchema);

