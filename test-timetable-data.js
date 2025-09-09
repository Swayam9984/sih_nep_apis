// Test timetable data to see what's in the database
const mongoose = require('mongoose');

const MONGODB_URI = 'mongodb+srv://swayam121july_db_user:swayamalumini@cluster0.3qdkhrp.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0';

async function testTimetableData() {
  try {
    console.log('🔗 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB!');

    const db = mongoose.connection.db;
    
    // Check what's in each collection
    console.log('\n📊 Checking database collections...');
    
    // Check courses
    const courses = await db.collection('courses').find({}).limit(5).toArray();
    console.log('\n📚 Courses (first 5):');
    courses.forEach(course => {
      console.log(`  - ID: ${course._id} (type: ${typeof course._id})`);
      console.log(`    Code: ${course.courseCode || 'N/A'}`);
      console.log(`    Name: ${course.courseName || 'N/A'}`);
      console.log(`    Active: ${course.isActive || 'N/A'}`);
    });

    // Check faculty
    const faculty = await db.collection('faculties').find({}).limit(5).toArray();
    console.log('\n👨‍🏫 Faculty (first 5):');
    faculty.forEach(f => {
      console.log(`  - ID: ${f._id} (type: ${typeof f._id})`);
      console.log(`    Faculty ID: ${f.facultyId || 'N/A'}`);
      console.log(`    Name: ${f.firstName || 'N/A'} ${f.lastName || 'N/A'}`);
      console.log(`    Active: ${f.isActive || 'N/A'}`);
    });

    // Check rooms
    const rooms = await db.collection('rooms').find({}).limit(5).toArray();
    console.log('\n🏫 Rooms (first 5):');
    rooms.forEach(room => {
      console.log(`  - ID: ${room._id} (type: ${typeof room._id})`);
      console.log(`    Room Number: ${room.roomNumber || 'N/A'}`);
      console.log(`    Type: ${room.type || 'N/A'}`);
      console.log(`    Active: ${room.isActive || 'N/A'}`);
    });

    // Check timeslots
    const timeslots = await db.collection('timeslots').find({}).limit(5).toArray();
    console.log('\n⏰ Timeslots (first 5):');
    timeslots.forEach(ts => {
      console.log(`  - ID: ${ts._id} (type: ${typeof ts._id})`);
      console.log(`    Day: ${ts.day || 'N/A'}`);
      console.log(`    Time: ${ts.startTime || 'N/A'} - ${ts.endTime || 'N/A'}`);
      console.log(`    Active: ${ts.isActive || 'N/A'}`);
    });

    console.log('\n✅ Database check completed!');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

testTimetableData();

