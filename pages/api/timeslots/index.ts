import { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '../../../lib/mongodb';
import Timeslot from '../../../models/Timeslot';
import { timeslotSchema } from '../../../lib/validation';
import { ApiResponse, PaginationParams } from '../../../lib/types';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ApiResponse>
) {
  try {
    await dbConnect();

    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access token required',
      });
    }

    const { verifyToken } = await import('../../../lib/jwt');
    const decoded = verifyToken(token);

    if (req.method === 'GET') {
      // Get all timeslots with pagination and search
      const {
        page = 1,
        limit = 10,
        sortBy = 'day',
        sortOrder = 'asc',
        search = '',
      } = req.query as PaginationParams;

      const query: any = {};
      if (search) {
        query.$or = [
          { day: { $regex: search, $options: 'i' } },
          { startTime: { $regex: search, $options: 'i' } },
          { endTime: { $regex: search, $options: 'i' } },
        ];
      }

      const timeslots = await Timeslot.find(query)
        .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1 })
        .limit(Number(limit) * 1)
        .skip((Number(page) - 1) * Number(limit))
        .select('-__v');

      const total = await Timeslot.countDocuments(query);

      res.status(200).json({
        success: true,
        message: 'Timeslots retrieved successfully',
        data: {
          timeslots,
          pagination: {
            currentPage: Number(page),
            totalPages: Math.ceil(total / Number(limit)),
            totalTimeslots: total,
            hasNext: Number(page) < Math.ceil(total / Number(limit)),
            hasPrev: Number(page) > 1,
          },
        },
      });
    } else if (req.method === 'POST') {
      // Create new timeslot
      if (decoded.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Insufficient permissions',
        });
      }

      const { error, value } = timeslotSchema.validate(req.body);
      if (error) {
        return res.status(400).json({
          success: false,
          message: error.details[0].message,
        });
      }

      // Calculate duration manually before creating the timeslot
      const start = new Date(`2000-01-01T${value.startTime}:00`);
      const end = new Date(`2000-01-01T${value.endTime}:00`);
      const duration = Math.round((end.getTime() - start.getTime()) / (1000 * 60));

      // Validate duration
      if (duration <= 0) {
        return res.status(400).json({
          success: false,
          message: 'End time must be after start time',
        });
      }
      if (duration < 30) {
        return res.status(400).json({
          success: false,
          message: 'Duration must be at least 30 minutes',
        });
      }
      if (duration > 180) {
        return res.status(400).json({
          success: false,
          message: 'Duration cannot exceed 180 minutes',
        });
      }

      // Create timeslot with calculated duration
      const timeslot = new Timeslot({
        day: value.day,
        startTime: value.startTime,
        endTime: value.endTime,
        duration: duration,
      });
      await timeslot.save();

      res.status(201).json({
        success: true,
        message: 'Timeslot created successfully',
        data: { timeslot },
      });
    } else {
      res.status(405).json({
        success: false,
        message: 'Method not allowed',
      });
    }
  } catch (error: any) {
    console.error('Timeslots API error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
}
