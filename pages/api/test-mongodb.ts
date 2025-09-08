import { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '../../lib/mongodb';
import { ApiResponse } from '../../lib/types';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ApiResponse>
) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed',
    });
  }

  try {
    await dbConnect();
    
    // Test data to store
    const testData = {
      name: 'MongoDB Test',
      message: 'This is a test document stored in your MongoDB database',
      timestamp: new Date(),
      type: 'connection_test'
    };

    // Create a simple test collection
    const mongoose = require('mongoose');
    const TestCollection = mongoose.model('TestCollection', new mongoose.Schema({
      name: String,
      message: String,
      timestamp: Date,
      type: String
    }));

    // Store the test data
    const testDoc = new TestCollection(testData);
    await testDoc.save();

    // Query to verify data was stored
    const savedData = await TestCollection.findOne({ type: 'connection_test' });

    res.status(200).json({
      success: true,
      message: 'Data successfully stored in MongoDB!',
      data: {
        stored: testData,
        retrieved: savedData,
        database: 'Connected to your MongoDB cluster',
        collection: 'TestCollection'
      }
    });

  } catch (error: any) {
    console.error('MongoDB test error:', error);
    res.status(500).json({
      success: false,
      message: 'Error storing data in MongoDB',
      error: error.message,
    });
  }
}
