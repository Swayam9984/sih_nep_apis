import { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '../../../lib/mongodb';
import Room from '../../../models/Room';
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
      // Get room by ID
      const room = await Room.findById(id);
      if (!room) {
        return res.status(404).json({
          success: false,
          message: 'Room not found',
        });
      }

      res.status(200).json({
        success: true,
        message: 'Room retrieved successfully',
        data: { room },
      });
    } else if (req.method === 'PUT') {
      // Update room
      if (decoded.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Insufficient permissions',
        });
      }

      const room = await Room.findByIdAndUpdate(
        id,
        req.body,
        { new: true, runValidators: true }
      );

      if (!room) {
        return res.status(404).json({
          success: false,
          message: 'Room not found',
        });
      }

      res.status(200).json({
        success: true,
        message: 'Room updated successfully',
        data: { room },
      });
    } else if (req.method === 'DELETE') {
      // Delete room
      if (decoded.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Insufficient permissions',
        });
      }

      const room = await Room.findByIdAndDelete(id);
      if (!room) {
        return res.status(404).json({
          success: false,
          message: 'Room not found',
        });
      }

      res.status(200).json({
        success: true,
        message: 'Room deleted successfully',
      });
    } else {
      res.status(405).json({
        success: false,
        message: 'Method not allowed',
      });
    }
  } catch (error: any) {
    console.error('Room API error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
}

