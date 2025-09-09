import { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '../../../lib/mongodb';
import Faculty from '../../../models/Faculty';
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
      // Get faculty by ID
      const faculty = await Faculty.findById(id);
      if (!faculty) {
        return res.status(404).json({
          success: false,
          message: 'Faculty not found',
        });
      }

      res.status(200).json({
        success: true,
        message: 'Faculty retrieved successfully',
        data: { faculty },
      });
    } else if (req.method === 'PUT') {
      // Update faculty
      if (decoded.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Insufficient permissions',
        });
      }

      const faculty = await Faculty.findByIdAndUpdate(
        id,
        req.body,
        { new: true, runValidators: true }
      );

      if (!faculty) {
        return res.status(404).json({
          success: false,
          message: 'Faculty not found',
        });
      }

      res.status(200).json({
        success: true,
        message: 'Faculty updated successfully',
        data: { faculty },
      });
    } else if (req.method === 'DELETE') {
      // Delete faculty
      if (decoded.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Insufficient permissions',
        });
      }

      const faculty = await Faculty.findByIdAndDelete(id);
      if (!faculty) {
        return res.status(404).json({
          success: false,
          message: 'Faculty not found',
        });
      }

      res.status(200).json({
        success: true,
        message: 'Faculty deleted successfully',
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

