// Debug script to test timeslot creation
const mongoose = require('mongoose');

// Test MongoDB URI (you'll need to update this with correct credentials)
const MONGODB_URI = 'mongodb+srv://sih_nep:sihnep@cluster0.3qdkhrp.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0';

// Define the schema exactly as in your model
const TimeslotSchema = new mongoose.Schema({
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
  console.log('🔧 Pre-save hook triggered');
  console.log('📊 Data before calculation:', {
    day: this.day,
    startTime: this.startTime,
    endTime: this.endTime,
    duration: this.duration
  });

  // Always calculate duration if startTime and endTime are present
  if (this.startTime && this.endTime) {
    const start = new Date(`2000-01-01T${this.startTime}:00`);
    const end = new Date(`2000-01-01T${this.endTime}:00`);
    const calculatedDuration = Math.round((end.getTime() - start.getTime()) / (1000 * 60));
    
    console.log('⏱️ Calculated duration:', calculatedDuration, 'minutes');
    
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
  
  console.log('✅ Pre-save hook completed successfully');
  next();
});

// Clear any existing model to avoid conflicts
if (mongoose.models.Timeslot) {
  delete mongoose.models.Timeslot;
}

const Timeslot = mongoose.model('Timeslot', TimeslotSchema);

async function debugTimeslotCreation() {
  try {
    console.log('🔗 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB!');

    // Test data - same as your request
    const testData = {
      day: "Monday",
      startTime: "09:00",
      endTime: "11:00"
    };

    console.log('\n📝 Testing timeslot creation with data:', testData);

    // Create timeslot
    const timeslot = new Timeslot(testData);
    
    console.log('📊 Timeslot object before save:', {
      day: timeslot.day,
      startTime: timeslot.startTime,
      endTime: timeslot.endTime,
      duration: timeslot.duration,
      isActive: timeslot.isActive
    });

    await timeslot.save();

    console.log('✅ Timeslot created successfully!');
    console.log('📊 Created timeslot:', {
      id: timeslot._id,
      day: timeslot.day,
      startTime: timeslot.startTime,
      endTime: timeslot.endTime,
      duration: timeslot.duration, // Should be 120 minutes (2 hours)
      isActive: timeslot.isActive,
      createdAt: timeslot.createdAt
    });

    // Clean up
    await Timeslot.findByIdAndDelete(timeslot._id);
    console.log('🧹 Test data cleaned up');

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('📊 Error details:', error);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

// Run the debug
debugTimeslotCreation();

