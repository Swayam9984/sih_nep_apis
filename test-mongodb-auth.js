// Test MongoDB connection with your credentials
const mongoose = require('mongoose');

// Test with your correct URI
const MONGODB_URI = 'mongodb+srv://swayam121july_db_user:swayamalumini@cluster0.3qdkhrp.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0';

async function testConnection() {
  try {
    console.log('🔗 Testing MongoDB connection...');
    console.log('📝 URI:', MONGODB_URI.replace(/\/\/.*@/, '//***:***@'));
    
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
    });
    
    console.log('✅ SUCCESS: Connected to MongoDB!');
    console.log('🎉 Your credentials are working!');
    
    // Test a simple operation
    const db = mongoose.connection.db;
    const collections = await db.listCollections().toArray();
    console.log('📊 Available collections:', collections.map(c => c.name));
    
  } catch (error) {
    console.error('❌ FAILED: MongoDB connection error');
    console.error('📋 Error details:', error.message);
    
    if (error.message.includes('authentication failed') || error.message.includes('bad auth')) {
      console.log('\n💡 SOLUTION:');
      console.log('1. Go to MongoDB Atlas Console: https://cloud.mongodb.com');
      console.log('2. Check "Database Access" - verify user exists and password is correct');
      console.log('3. Check "Network Access" - ensure your IP is whitelisted');
      console.log('4. Get the correct connection string from "Connect" button');
      console.log('5. Update your config.env file with the correct URI');
    }
  } finally {
    if (mongoose.connection.readyState === 1) {
      await mongoose.disconnect();
      console.log('🔌 Disconnected from MongoDB');
    }
  }
}

testConnection();
