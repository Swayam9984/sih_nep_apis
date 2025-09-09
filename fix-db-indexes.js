// Fix database indexes to resolve the userId_1 unique constraint issue
const mongoose = require('mongoose');

const MONGODB_URI = 'mongodb+srv://swayam121july_db_user:swayamalumini@cluster0.3qdkhrp.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0';

async function fixIndexes() {
  try {
    console.log('🔗 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB!');

    const db = mongoose.connection.db;
    
    console.log('\n🔧 Fixing students collection indexes...');
    
    // Drop the problematic userId_1 index
    try {
      await db.collection('students').dropIndex('userId_1');
      console.log('✅ Dropped userId_1 index');
    } catch (error) {
      console.log('⚠️ userId_1 index not found or already dropped:', error.message);
    }

    // Create a new sparse index for userId (allows multiple null values)
    try {
      await db.collection('students').createIndex(
        { userId: 1 }, 
        { 
          unique: true, 
          sparse: true,
          background: true,
          name: 'userId_1_sparse'
        }
      );
      console.log('✅ Created sparse userId index');
    } catch (error) {
      console.log('⚠️ Error creating sparse userId index:', error.message);
    }

    // Check current indexes
    console.log('\n📊 Current students collection indexes:');
    const indexes = await db.collection('students').indexes();
    indexes.forEach(index => {
      console.log(`  - ${index.name}: ${JSON.stringify(index.key)} (unique: ${index.unique}, sparse: ${index.sparse})`);
    });

    console.log('\n✅ Index fixes completed!');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

fixIndexes();

