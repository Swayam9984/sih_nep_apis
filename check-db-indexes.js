// Check database indexes to understand the userId_1 error
const mongoose = require('mongoose');

const MONGODB_URI = 'mongodb+srv://swayam121july_db_user:swayamalumini@cluster0.3qdkhrp.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0';

async function checkIndexes() {
  try {
    console.log('🔗 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB!');

    const db = mongoose.connection.db;
    
    // Check students collection indexes
    console.log('\n📊 Checking students collection indexes...');
    const studentsIndexes = await db.collection('students').indexes();
    console.log('Students indexes:', JSON.stringify(studentsIndexes, null, 2));

    // Check if there are any existing students
    console.log('\n👥 Checking existing students...');
    const existingStudents = await db.collection('students').find({}).limit(5).toArray();
    console.log('Existing students count:', existingStudents.length);
    if (existingStudents.length > 0) {
      console.log('Sample student:', JSON.stringify(existingStudents[0], null, 2));
    }

    // Check if there's a userId field in existing documents
    const studentsWithUserId = await db.collection('students').find({ userId: { $exists: true } }).limit(3).toArray();
    console.log('\n🔍 Students with userId field:', studentsWithUserId.length);
    if (studentsWithUserId.length > 0) {
      console.log('Sample with userId:', JSON.stringify(studentsWithUserId[0], null, 2));
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

checkIndexes();

