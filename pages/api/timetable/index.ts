import { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '../../../lib/mongodb';
import Timetable from '../../../models/Timetable';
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
      // Get all timetables with pagination and search
      const {
        page = 1,
        limit = 10,
        sortBy = 'createdAt',
        sortOrder = 'desc',
        search = '',
        semester,
        year,
        status,
      } = req.query as PaginationParams & {
        semester?: string;
        year?: string;
        status?: string;
      };

      const query: any = {};
      
      if (search) {
        query.$or = [
          { name: { $regex: search, $options: 'i' } },
        ];
      }
      
      if (semester) {
        query.semester = parseInt(semester);
      }
      
      if (year) {
        query.year = parseInt(year);
      }
      
      if (status) {
        query.status = status;
      }

      const timetables = await Timetable.find(query)
        .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1 })
        .limit(Number(limit) * 1)
        .skip((Number(page) - 1) * Number(limit))
        .select('-slots -analytics -conflicts')
        .populate('createdBy', 'firstName lastName email');

      const total = await Timetable.countDocuments(query);

      res.status(200).json({
        success: true,
        message: 'Timetables retrieved successfully',
        data: {
          timetables,
          pagination: {
            currentPage: Number(page),
            totalPages: Math.ceil(total / Number(limit)),
            totalTimetables: total,
            hasNext: Number(page) < Math.ceil(total / Number(limit)),
            hasPrev: Number(page) > 1,
          },
        },
      });
    } else {
      res.status(405).json({
        success: false,
        message: 'Method not allowed',
      });
    }
  } catch (error: any) {
    console.error('Timetables API error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
}

