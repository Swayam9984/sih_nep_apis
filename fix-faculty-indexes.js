// Fix faculty database indexes to resolve the userId_1 unique constraint issue
const mongoose = require('mongoose');

const MONGODB_URI = 'mongodb+srv://swayam121july_db_user:swayamalumini@cluster0.3qdkhrp.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0';

async function fixFacultyIndexes() {
  try {
    console.log('🔗 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB!');

    const db = mongoose.connection.db;
    
    console.log('\n🔧 Fixing faculties collection indexes...');
    
    // Drop the problematic indexes
    try {
      await db.collection('faculties').dropIndex('userId_1');
      console.log('✅ Dropped userId_1 index from faculties');
    } catch (error) {
      console.log('⚠️ userId_1 index not found or already dropped in faculties:', error.message);
    }

    try {
      await db.collection('faculties').dropIndex('employeeId_1');
      console.log('✅ Dropped employeeId_1 index from faculties');
    } catch (error) {
      console.log('⚠️ employeeId_1 index not found or already dropped in faculties:', error.message);
    }

    // Create new sparse indexes (allows multiple null values)
    try {
      await db.collection('faculties').createIndex(
        { userId: 1 }, 
        { 
          unique: true, 
          sparse: true,
          background: true,
          name: 'userId_1_sparse'
        }
      );
      console.log('✅ Created sparse userId index for faculties');
    } catch (error) {
      console.log('⚠️ Error creating sparse userId index for faculties:', error.message);
    }

    try {
      await db.collection('faculties').createIndex(
        { employeeId: 1 }, 
        { 
          unique: true, 
          sparse: true,
          background: true,
          name: 'employeeId_1_sparse'
        }
      );
      console.log('✅ Created sparse employeeId index for faculties');
    } catch (error) {
      console.log('⚠️ Error creating sparse employeeId index for faculties:', error.message);
    }

    // Check current indexes
    console.log('\n📊 Current faculties collection indexes:');
    const indexes = await db.collection('faculties').indexes();
    indexes.forEach(index => {
      console.log(`  - ${index.name}: ${JSON.stringify(index.key)} (unique: ${index.unique}, sparse: ${index.sparse})`);
    });

    console.log('\n✅ Faculty index fixes completed!');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

fixFacultyIndexes();
