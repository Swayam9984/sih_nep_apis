const mongoose = require('mongoose');

// Test different MongoDB URIs
const MONGODB_URIS = [
  'mongodb+srv://sih_nep:sihnep@cluster0.3qdkhrp.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0',
  'mongodb+srv://sih_nep:sihnep@cluster0.3qdkhrp.mongodb.net/test?retryWrites=true&w=majority&appName=Cluster0',
  'mongodb+srv://sih_nep:sihnep@cluster0.3qdkhrp.mongodb.net/',
  'mongodb+srv://sih_nep:sihnep@cluster0.3qdkhrp.mongodb.net/test'
];

// Test connection with detailed error handling
async function testConnection(uri, index) {
  console.log(`\n🔗 Testing connection ${index + 1}:`);
  console.log(`URI: ${uri.replace(/\/\/.*@/, '//***:***@')}`); // Hide credentials in output
  
  try {
    console.log('⏳ Connecting to MongoDB...');
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
      socketTimeoutMS: 10000
    });
    
    console.log('✅ Successfully connected to MongoDB!');
    
    // Test database operations
    console.log('📊 Testing database operations...');
    
    // List all databases
    try {
      const admin = mongoose.connection.db.admin();
      const dbs = await admin.listDatabases();
      console.log('📊 Available databases:', dbs.databases.map(db => db.name));
    } catch (dbError) {
      console.log('⚠️ Could not list databases (permission issue):', dbError.message);
    }
    
    // Test creating a simple document
    const testSchema = new mongoose.Schema({
      name: String,
      message: String,
      timestamp: { type: Date, default: Date.now }
    });
    
    const TestModel = mongoose.model('TestConnection', testSchema);
    
    // Create a test document
    const testDoc = new TestModel({
      name: 'Connection Test',
      message: 'This is a test document to verify MongoDB connection'
    });
    
    await testDoc.save();
    console.log('✅ Test document saved successfully!');
    
    // Find the test document
    const foundDoc = await TestModel.findOne({ name: 'Connection Test' });
    console.log('📄 Found document:', foundDoc);
    
    // Clean up - delete the test document
    await TestModel.deleteOne({ name: 'Connection Test' });
    console.log('🧹 Test document cleaned up');
    
    console.log('🎉 All tests passed! This connection string works.');
    return true;
    
  } catch (error) {
    console.error('❌ Connection failed:', error.message);
    
    // Provide specific error guidance
    if (error.message.includes('authentication failed') || error.message.includes('bad auth')) {
      console.log('💡 Authentication Error - Check your username and password in MongoDB Atlas');
    } else if (error.message.includes('timeout')) {
      console.log('💡 Timeout Error - Check your network connection and IP whitelist');
    } else if (error.message.includes('ENOTFOUND')) {
      console.log('💡 DNS Error - Check your cluster URL');
    } else {
      console.log('💡 Other Error - Check MongoDB Atlas console for cluster status');
    }
    
    return false;
  } finally {
    if (mongoose.connection.readyState === 1) {
      await mongoose.disconnect();
      console.log('🔌 Disconnected from MongoDB');
    }
  }
}

// Test all connection strings
async function runAllTests() {
  console.log('🚀 Starting MongoDB Connection Tests...\n');
  
  let successCount = 0;
  
  for (let i = 0; i < MONGODB_URIS.length; i++) {
    const success = await testConnection(MONGODB_URIS[i], i);
    if (success) {
      successCount++;
      console.log(`\n✅ Connection ${i + 1} SUCCESSFUL! Use this URI in your application.`);
      break; // Stop testing if we find a working connection
    }
  }
  
  console.log(`\n📊 Test Results: ${successCount}/${MONGODB_URIS.length} connections successful`);
  
  if (successCount === 0) {
    console.log('\n❌ No working connections found. Please check:');
    console.log('1. MongoDB Atlas console - verify user exists and has correct password');
    console.log('2. Network Access - ensure your IP is whitelisted');
    console.log('3. Cluster status - ensure cluster is running');
    console.log('4. Connection string format - verify the URI is correct');
  } else {
    console.log('\n🎉 At least one connection works! You can now store data in MongoDB.');
  }
}

// Run all tests
runAllTests().catch(console.error);
