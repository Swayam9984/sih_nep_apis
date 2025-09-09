import { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '../../../lib/mongodb';
import Faculty from '../../../models/Faculty';
import { facultySchema } from '../../../lib/validation';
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
      // Get all faculty with pagination and search
      const {
        page = 1,
        limit = 10,
        sortBy = 'createdAt',
        sortOrder = 'desc',
        search = '',
      } = req.query as PaginationParams;

      const query: any = {};
      if (search) {
        query.$or = [
          { firstName: { $regex: search, $options: 'i' } },
          { lastName: { $regex: search, $options: 'i' } },
          { facultyId: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } },
          { department: { $regex: search, $options: 'i' } },
        ];
      }

      const faculty = await Faculty.find(query)
        .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1 })
        .limit(Number(limit) * 1)
        .skip((Number(page) - 1) * Number(limit))
        .select('-__v');

      const total = await Faculty.countDocuments(query);

      res.status(200).json({
        success: true,
        message: 'Faculty retrieved successfully',
        data: {
          faculty,
          pagination: {
            currentPage: Number(page),
            totalPages: Math.ceil(total / Number(limit)),
            totalFaculty: total,
            hasNext: Number(page) < Math.ceil(total / Number(limit)),
            hasPrev: Number(page) > 1,
          },
        },
      });
    } else if (req.method === 'POST') {
      // Create new faculty
      if (decoded.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Insufficient permissions',
        });
      }

      const { error, value } = facultySchema.validate(req.body);
      if (error) {
        return res.status(400).json({
          success: false,
          message: error.details[0].message,
        });
      }

      const faculty = new Faculty(value);
      await faculty.save();

      res.status(201).json({
        success: true,
        message: 'Faculty created successfully',
        data: { faculty },
      });
    } else {
      res.status(405).json({
        success: false,
        message: 'Method not allowed',
      });
    }
  } catch (error: any) {
    console.error('Faculty API error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
}

