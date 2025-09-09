import { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '../../../lib/mongodb';
import Course from '../../../models/Course';
import { ApiResponse } from '../../../lib/types';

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

    const { id } = req.query;

    if (req.method === 'GET') {
      // Get course by ID
      const course = await Course.findById(id);
      if (!course) {
        return res.status(404).json({
          success: false,
          message: 'Course not found',
        });
      }

      res.status(200).json({
        success: true,
        message: 'Course retrieved successfully',
        data: { course },
      });
    } else if (req.method === 'PUT') {
      // Update course
      if (decoded.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Insufficient permissions',
        });
      }

      const course = await Course.findByIdAndUpdate(
        id,
        req.body,
        { new: true, runValidators: true }
      );

      if (!course) {
        return res.status(404).json({
          success: false,
          message: 'Course not found',
        });
      }

      res.status(200).json({
        success: true,
        message: 'Course updated successfully',
        data: { course },
      });
    } else if (req.method === 'DELETE') {
      // Delete course
      if (decoded.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Insufficient permissions',
        });
      }

      const course = await Course.findByIdAndDelete(id);
      if (!course) {
        return res.status(404).json({
          success: false,
          message: 'Course not found',
        });
      }

      res.status(200).json({
        success: true,
        message: 'Course deleted successfully',
      });
    } else {
      res.status(405).json({
        success: false,
        message: 'Method not allowed',
      });
    }
  } catch (error: any) {
    console.error('Course API error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
}

