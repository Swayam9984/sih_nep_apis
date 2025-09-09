// Test timeslot creation
const mongoose = require('mongoose');

// Your MongoDB URI (update with correct credentials)
const MONGODB_URI = 'mongodb+srv://sih_nep:sihnep@cluster0.3qdkhrp.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0';

// Timeslot schema (same as in your model)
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
  if (this.startTime && this.endTime) {
    const start = new Date(`2000-01-01T${this.startTime}:00`);
    const end = new Date(`2000-01-01T${this.endTime}:00`);
    const calculatedDuration = Math.round((end.getTime() - start.getTime()) / (1000 * 60));
    
    // Only set duration if it's positive and within valid range
    if (calculatedDuration > 0 && calculatedDuration >= 30 && calculatedDuration <= 180) {
      this.duration = calculatedDuration;
    } else {
      return next(new Error('Invalid time range: duration must be between 30 and 180 minutes'));
    }
  } else {
    return next(new Error('Both startTime and endTime are required to calculate duration'));
  }
  next();
});

const Timeslot = mongoose.model('Timeslot', TimeslotSchema);

async function testTimeslotCreation() {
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

    // Test with different time ranges
    const testCases = [
      { day: "Tuesday", startTime: "10:00", endTime: "10:30" }, // 30 minutes
      { day: "Wednesday", startTime: "14:00", endTime: "16:30" }, // 150 minutes
      { day: "Thursday", startTime: "08:00", endTime: "12:00" }, // 240 minutes (should fail)
    ];

    console.log('\n🧪 Testing different time ranges...');
    
    for (let i = 0; i < testCases.length; i++) {
      const testCase = testCases[i];
      console.log(`\nTest ${i + 1}: ${testCase.day} ${testCase.startTime}-${testCase.endTime}`);
      
      try {
        const testTimeslot = new Timeslot(testCase);
        await testTimeslot.save();
        console.log(`✅ Success: Duration = ${testTimeslot.duration} minutes`);
        
        // Clean up
        await Timeslot.findByIdAndDelete(testTimeslot._id);
      } catch (error) {
        console.log(`❌ Failed: ${error.message}`);
      }
    }

    // Clean up the first test timeslot
    await Timeslot.findByIdAndDelete(timeslot._id);
    console.log('\n🧹 Test data cleaned up');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

// Run the test
testTimeslotCreation();

