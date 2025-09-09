// MongoDB Data Storage Examples
// This file shows how to store different types of data in your MongoDB database

const mongoose = require('mongoose');

// Your MongoDB URI
const MONGODB_URI = 'mongodb+srv://sih_nep:sihnep@cluster0.3qdkhrp.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0';

// Connect to MongoDB
async function connectDB() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  }
}

// Example 1: Store User Data
async function storeUserData() {
  console.log('\n👤 Storing User Data...');
  
  const userSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['admin', 'faculty', 'student'], required: true },
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    phone: { type: String, unique: true, sparse: true },
    isActive: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now }
  });

  const User = mongoose.model('User', userSchema);

  try {
    const user = new User({
      email: 'test@example.com',
      password: 'hashedpassword123',
      role: 'admin',
      firstName: 'Test',
      lastName: 'User',
      phone: '+1234567890'
    });

    await user.save();
    console.log('✅ User data stored successfully');
  } catch (error) {
    console.log('⚠️ User might already exist:', error.message);
  }
}

// Example 2: Store Course Data
async function storeCourseData() {
  console.log('\n📚 Storing Course Data...');
  
  const courseSchema = new mongoose.Schema({
    code: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    credits: { type: Number, required: true },
    department: { type: String, required: true },
    description: String,
    isActive: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now }
  });

  const Course = mongoose.model('Course', courseSchema);

  try {
    const course = new Course({
      code: 'CS101',
      name: 'Introduction to Computer Science',
      credits: 3,
      department: 'Computer Science',
      description: 'Basic concepts of computer science and programming'
    });

    await course.save();
    console.log('✅ Course data stored successfully');
  } catch (error) {
    console.log('⚠️ Course might already exist:', error.message);
  }
}

// Example 3: Store Faculty Data
async function storeFacultyData() {
  console.log('\n👨‍🏫 Storing Faculty Data...');
  
  const facultySchema = new mongoose.Schema({
    employeeId: { type: String, required: true, unique: true },
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    department: { type: String, required: true },
    designation: { type: String, required: true },
    phone: String,
    officeLocation: String,
    isActive: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now }
  });

  const Faculty = mongoose.model('Faculty', facultySchema);

  try {
    const faculty = new Faculty({
      employeeId: 'FAC001',
      firstName: 'Dr. John',
      lastName: 'Smith',
      email: 'john.smith@university.edu',
      department: 'Computer Science',
      designation: 'Professor',
      phone: '+1234567891',
      officeLocation: 'Building A, Room 101'
    });

    await faculty.save();
    console.log('✅ Faculty data stored successfully');
  } catch (error) {
    console.log('⚠️ Faculty might already exist:', error.message);
  }
}

// Example 4: Store Student Data
async function storeStudentData() {
  console.log('\n🎓 Storing Student Data...');
  
  const studentSchema = new mongoose.Schema({
    studentId: { type: String, required: true, unique: true },
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    program: { type: String, required: true },
    year: { type: Number, required: true },
    phone: String,
    address: String,
    isActive: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now }
  });

  const Student = mongoose.model('Student', studentSchema);

  try {
    const student = new Student({
      studentId: 'STU001',
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'jane.doe@student.university.edu',
      program: 'Computer Science',
      year: 2,
      phone: '+1234567892',
      address: '123 University Ave, City, State'
    });

    await student.save();
    console.log('✅ Student data stored successfully');
  } catch (error) {
    console.log('⚠️ Student might already exist:', error.message);
  }
}

// Example 5: Store Room Data
async function storeRoomData() {
  console.log('\n🏫 Storing Room Data...');
  
  const roomSchema = new mongoose.Schema({
    roomNumber: { type: String, required: true, unique: true },
    building: { type: String, required: true },
    capacity: { type: Number, required: true },
    roomType: { type: String, enum: ['lecture', 'lab', 'seminar', 'conference'], required: true },
    facilities: [String],
    isActive: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now }
  });

  const Room = mongoose.model('Room', roomSchema);

  try {
    const room = new Room({
      roomNumber: 'A101',
      building: 'Building A',
      capacity: 50,
      roomType: 'lecture',
      facilities: ['projector', 'whiteboard', 'air_conditioning']
    });

    await room.save();
    console.log('✅ Room data stored successfully');
  } catch (error) {
    console.log('⚠️ Room might already exist:', error.message);
  }
}

// Example 6: Query and Display Data
async function queryData() {
  console.log('\n📊 Querying Data...');
  
  try {
    // Query all users
    const User = mongoose.model('User');
    const users = await User.find({});
    console.log('👥 Users in database:', users.length);
    
    // Query all courses
    const Course = mongoose.model('Course');
    const courses = await Course.find({});
    console.log('📚 Courses in database:', courses.length);
    
    // Query all faculty
    const Faculty = mongoose.model('Faculty');
    const faculty = await Faculty.find({});
    console.log('👨‍🏫 Faculty in database:', faculty.length);
    
    // Query all students
    const Student = mongoose.model('Student');
    const students = await Student.find({});
    console.log('🎓 Students in database:', students.length);
    
    // Query all rooms
    const Room = mongoose.model('Room');
    const rooms = await Room.find({});
    console.log('🏫 Rooms in database:', rooms.length);
    
  } catch (error) {
    console.log('⚠️ Error querying data:', error.message);
  }
}

// Main function to run all examples
async function main() {
  await connectDB();
  
  await storeUserData();
  await storeCourseData();
  await storeFacultyData();
  await storeStudentData();
  await storeRoomData();
  
  await queryData();
  
  console.log('\n✅ All data storage examples completed!');
  await mongoose.disconnect();
  console.log('🔌 Disconnected from MongoDB');
}

// Run the examples
if (require.main === module) {
  main().catch(console.error);
}

module.exports = {
  connectDB,
  storeUserData,
  storeCourseData,
  storeFacultyData,
  storeStudentData,
  storeRoomData,
  queryData
};

