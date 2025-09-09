import { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '../../lib/mongodb';
import Timeslot from '../../models/Timeslot';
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

    const { day, startTime, endTime } = req.body;

    // Basic validation
    if (!day || !startTime || !endTime) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: day, startTime, endTime',
      });
    }

    // Create timeslot directly without Joi validation
    const timeslot = new Timeslot({
      day,
      startTime,
      endTime,
    });

    // Save the timeslot (this will trigger the pre-save hook)
    await timeslot.save();

    res.status(201).json({
      success: true,
      message: 'Timeslot created successfully',
      data: {
        timeslot: {
          id: timeslot._id,
          day: timeslot.day,
          startTime: timeslot.startTime,
          endTime: timeslot.endTime,
          duration: timeslot.duration,
          isActive: timeslot.isActive,
          createdAt: timeslot.createdAt,
        },
      },
    });

  } catch (error: any) {
    console.error('Test timeslot creation error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating timeslot',
      error: error.message,
    });
  }
}

